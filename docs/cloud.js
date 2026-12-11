'use strict';
window.StudyCloud=(()=>{
  const cfg=window.CT003_CONFIG||{};
  const enabled=Boolean(cfg.supabaseUrl&&cfg.supabaseKey&&window.createStudyClient);
  const client=enabled?window.createStudyClient(cfg.supabaseUrl,cfg.supabaseKey):null;
  let user=null,epoch=0,revision=null,ready=false,writing=false,changes=0,pending=null,timer=null,channel=null,hooks={},status=enabled?'Đang kết nối':'Lưu trên thiết bị';
  const key=id=>`ct003:v2:${id?'user:'+id:'guest'}`;
  const emit=message=>{status=message;hooks.status?.(message);};
  const cached=id=>{try{return JSON.parse(localStorage.getItem(key(id))||'null');}catch{return null;}};
  const dirty=id=>localStorage.getItem(key(id)+':dirty')==='1';
  async function pull(token=epoch,replace=false){
    if(!user)return;
    const id=user.id,version=changes;
    ready=false;emit('Đang tải tiến độ');
    const {data,error}=await client.from('learning_states').select('payload,revision').eq('user_id',id).maybeSingle();
    if(token!==epoch||id!==user?.id)return;
    if(error){emit('Chưa tải được đám mây · giữ bản cục bộ');return;}
    revision=data?.revision??null;
    if((!replace&&dirty(id))||version!==changes){ready=false;emit('Có bản cục bộ chưa gửi · chọn bản cần giữ');return;}
    ready=true;localStorage.removeItem(key(id)+':dirty');localStorage.setItem(key(id),JSON.stringify(data?.payload||null));
    hooks.remote?.(data?.payload||null);
    emit('Đã đồng bộ');
  }
  async function owner(next){
    if((next?.id||null)===(user?.id||null)&&epoch>0)return;
    const token=++epoch;clearTimeout(timer);pending=null;ready=false;writing=false;revision=null;
    if(channel){client.removeChannel(channel);channel=null;}
    user=next;hooks.owner?.(user,cached(user?.id));
    if(!user){emit('Lưu trên thiết bị');return;}
    await pull(token);
    if(token!==epoch)return;
    channel=client.channel('state-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'learning_states',filter:`user_id=eq.${user.id}`},p=>{
      if(token!==epoch)return;
      if(!writing&&p.new?.revision!==revision){ready=false;emit('Có bản mới · mở Tài khoản để chọn');}
    }).subscribe();
  }
  async function flush(){
    if(writing||!ready)return;
    const job=pending;pending=null;
    if(!job||job.epoch!==epoch||job.id!==user?.id)return;
    writing=true;
    const row={user_id:job.id,payload:job.payload,revision:(revision??0)+1,updated_at:new Date().toISOString()};
    let result;
    try{if(revision===null)result=await client.from('learning_states').insert(row).select('revision');
    else result=await client.from('learning_states').update(row).eq('user_id',job.id).eq('revision',revision).select('revision');}catch(error){result={error};}
    if(job.epoch!==epoch||job.id!==user?.id)return;
    writing=false;
    if(result.error||!result.data?.length){ready=false;emit('Chưa đồng bộ · mở Tài khoản để chọn bản');return;}
    revision=result.data[0].revision;
    if(pending)await flush();else{localStorage.removeItem(key(job.id)+':dirty');emit('Đã đồng bộ');}
  }
  return {
    enabled,get user(){return user;},get status(){return status;},
    async init(nextHooks){hooks=nextHooks;if(!client){hooks.status?.(status);return;}
      client.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>owner(session?.user||null),0);});
      const {data,error}=await client.auth.getSession();if(error)emit('Chưa kết nối tài khoản');else await owner(data.session?.user||null);
    },
    persist(payload){changes++;const id=user?.id;try{localStorage.setItem(key(id),JSON.stringify(payload));}catch{emit('Không lưu được trên thiết bị');}
      if(!id)return;
      localStorage.setItem(key(id)+':dirty','1');
      pending={id,epoch,payload:JSON.parse(JSON.stringify(payload))};
      if(!ready){emit('Đã lưu cục bộ · đám mây chưa sẵn sàng');return;}
      clearTimeout(timer);timer=setTimeout(flush,900);emit('Đã lưu cục bộ · đang đồng bộ');
    },
    cached:()=>cached(user?.id),
    async send(email){if(!client)throw Error('Supabase chưa được cấu hình.');const {error}=await client.auth.signInWithOtp({email,options:{shouldCreateUser:true}});if(error)throw error;},
    async verify(email,token){const {error}=await client.auth.verifyOtp({email,token,type:'email'});if(error)throw error;},
    async logout(){if(!client)return;clearTimeout(timer);pending=null;const {error}=await client.auth.signOut();if(error)throw error;await owner(null);},
    async reload(){if(writing)throw Error('Đang ghi tiến độ, thử lại sau một chút.');clearTimeout(timer);pending=null;await pull(epoch,true);},
    async useLocal(){if(!user||writing)throw Error('Chưa sẵn sàng, thử lại sau.');const id=user.id,token=epoch;ready=false;const {data,error}=await client.from('learning_states').select('revision').eq('user_id',id).maybeSingle();if(token!==epoch)return;if(error)throw error;revision=data?.revision??null;ready=true;pending={id,epoch,payload:cached(id)||{}};await flush();},
    async upload(file){if(!user)throw Error('Cần đăng nhập.');if(file.size>5*1024*1024)throw Error('Tối đa 5 MB mỗi tệp.');const allowed=['application/pdf','text/plain','image/png','image/jpeg'];if(!allowed.includes(file.type))throw Error('Chỉ nhận PDF, TXT, PNG, JPG.');const id=user.id;const name=`${id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;const {error}=await client.storage.from('assignments').upload(name,file,{upsert:false,contentType:file.type});if(error)throw error;},
    async files(){if(!user)return[];const id=user.id,token=epoch;const {data,error}=await client.storage.from('assignments').list(id,{limit:50,sortBy:{column:'created_at',order:'desc'}});if(token!==epoch)return[];if(error)throw error;return (data||[]).map(f=>({...f,path:id+'/'+f.name}));},
    async download(path){if(!user||!path.startsWith(user.id+'/'))throw Error('Không có quyền.');const token=epoch,id=user.id;const {data,error}=await client.storage.from('assignments').createSignedUrl(path,60);if(token!==epoch||id!==user?.id)throw Error('Tài khoản đã thay đổi.');if(error)throw error;return data.signedUrl;}
  };
})();
