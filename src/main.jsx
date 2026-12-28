import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MessageCircle, Users, Settings, Search, Plus, Moon, Sun, ArrowLeft, Send, Paperclip, MoreHorizontal, CheckCheck, Mic, Square, Play, Pause, Camera, ImagePlus } from 'lucide-react';
import './style.css';
import './classic.css';

const demoChats = [
 {id:1,name:'Александр',user:'@alex_777',message:'Увидимся сегодня?',time:'16:42',unread:2,color:'blue',online:true},
 {id:2,name:'Максим',user:'@maksim',message:'Отправил фотографию',time:'15:18',unread:0,color:'violet',online:true},
 {id:3,name:'Команда LUMEN',user:'@lumen_team',message:'Добро пожаловать!',time:'Вчера',unread:0,color:'green',group:true},
 {id:4,name:'Даниил',user:'@danik',message:'Хорошо, договорились',time:'Вчера',unread:0,color:'orange'}
];
function App(){
 const [theme,setTheme]=useState(localStorage.getItem('lumen-theme')||'dark');
 const [profilePhoto,setProfilePhoto]=useState(localStorage.getItem('lumen-profile-photo')||'');
 const photoInput=useRef(null);
 const choosePhoto=e=>{
   const file=e.target.files?.[0];if(!file)return;
   if(!file.type.startsWith('image/')){alert('Выбери изображение.');return}
   if(file.size>5*1024*1024){alert('Фото должно быть не больше 5 МБ.');return}
   const reader=new FileReader();
   reader.onload=()=>{try{localStorage.setItem('lumen-profile-photo',reader.result);setProfilePhoto(reader.result)}catch(err){alert('Не удалось сохранить фото. Попробуй изображение меньшего размера.')}};
   reader.readAsDataURL(file);e.target.value='';
 };
 const [tab,setTab]=useState('chats'),[query,setQuery]=useState(''),[active,setActive]=useState(null);
 const [message,setMessage]=useState(''),[sent,setSent]=useState({}),[settings,setSettings]=useState(false);
 const [recording,setRecording]=useState(false),[recordSeconds,setRecordSeconds]=useState(0),[playing,setPlaying]=useState(null);
 const recorder=useRef(null),chunks=useRef([]),timer=useRef(null),messagesEnd=useRef(null);
 const filtered=demoChats.filter(c=>(c.name+c.user+c.message).toLowerCase().includes(query.toLowerCase()));
 const changeTheme=t=>{setTheme(t);localStorage.setItem('lumen-theme',t)};
 useEffect(()=>{
   const vv=window.visualViewport;
   const update=()=>{const h=vv?.height||window.innerHeight;document.documentElement.style.setProperty('--lumen-vh',h+'px');document.documentElement.style.setProperty('--lumen-keyboard',Math.max(0,window.innerHeight-h-(vv?.offsetTop||0))+'px')};
   update();vv?.addEventListener('resize',update);vv?.addEventListener('scroll',update);window.addEventListener('resize',update);
   return()=>{vv?.removeEventListener('resize',update);vv?.removeEventListener('scroll',update);window.removeEventListener('resize',update);clearInterval(timer.current)};
 },[]);
 useEffect(()=>{messagesEnd.current?.scrollIntoView({behavior:'smooth',block:'end'})},[active,sent]);
 const addMessage=(item)=>{if(!active)return;setSent(p=>({...p,[active.id]:[...(p[active.id]||[]),{...item,id:Date.now()+Math.random()}]}))};
 const send=()=>{if(!message.trim()||!active)return;addMessage({type:'text',text:message.trim()});setMessage('')};
 const startRecording=async()=>{
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){alert('Запись аудио не поддерживается этим устройством или WebView.');return}
   try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:true});
     const mime=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
     const mr=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);chunks.current=[];
     mr.ondataavailable=e=>{if(e.data.size)chunks.current.push(e.data)};
     mr.onstop=()=>{const blob=new Blob(chunks.current,{type:mr.mimeType||'audio/webm'});stream.getTracks().forEach(t=>t.stop());if(blob.size){const url=URL.createObjectURL(blob);addMessage({type:'audio',url,duration:recordSeconds})}setRecording(false);clearInterval(timer.current)};
     recorder.current=mr;mr.start();setRecordSeconds(0);setRecording(true);
     timer.current=setInterval(()=>setRecordSeconds(s=>s+1),1000);
   }catch(e){alert('Нет доступа к микрофону. Разреши LUMEN использовать микрофон в настройках Android.')}
 };
 const stopRecording=()=>{if(recorder.current&&recorder.current.state!=='inactive')recorder.current.stop();setRecording(false);clearInterval(timer.current)};
 const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
 return <main className={theme}><div className="shell">
 {active?<section className="conversation">
  <header className="chatHeader glass"><button className="icon" onClick={()=>setActive(null)}><ArrowLeft/></button><div className={'avatar '+active.color}>{active.name[0]}</div><div className="heading"><b>{active.name}</b><span>{active.online?'в сети':active.user}</span></div><button className="icon"><MoreHorizontal/></button></header>
  <div className="messages"><div className="day">Сегодня</div><div className="bubble received">Привет!<small>16:40</small></div>{(sent[active.id]||[]).map(item=><div className="bubble outgoing" key={item.id}>{item.type==='audio'?<div className="audioMessage"><button className="audioPlay" onClick={()=>{const a=document.getElementById('audio-'+item.id);if(a){if(a.paused){a.play();setPlaying(item.id)}else{a.pause();setPlaying(null)}}}}>{playing===item.id?<Pause size={17}/>:<Play size={17}/>}</button><div className="audioTrack"><div className="audioWave"/><small>{fmt(item.duration||0)}</small></div><audio id={'audio-'+item.id} src={item.url} onEnded={()=>setPlaying(null)} /></div>:item.text}<small>Сейчас <CheckCheck size={13}/></small></div>)}<div ref={messagesEnd}/></div>
  <form className="composer glass" onSubmit={e=>{e.preventDefault();send()}}>
   <button type="button" className="icon attach" aria-label="Прикрепить"><Paperclip/></button>
   <input value={message} onChange={e=>setMessage(e.target.value)} placeholder="Сообщение..." />
   {message.trim()?<button className="send" type="submit" aria-label="Отправить"><Send size={18}/></button>:recording?<button className="recordButton recording" type="button" onClick={stopRecording} aria-label="Остановить запись"><Square size={18}/><span>{fmt(recordSeconds)}</span></button>:<button className="recordButton" type="button" onClick={startRecording} aria-label="Записать голосовое сообщение"><Mic size={20}/></button>}
  </form>
 </section>:<>
  <header className="top"><div className="brand"><div className="logo">L</div><div><h1>{settings?'Настройки':tab==='chats'?'Сообщения':tab==='contacts'?'Контакты':'Профиль'}</h1></div></div><button className="icon glass" onClick={()=>setSettings(!settings)}><Settings/></button></header>
  {settings?<section className="settings"><h2>Внешний вид</h2><div className="themes"><button className={'themeCard '+(theme==='dark'?'selected':'')} onClick={()=>changeTheme('dark')}><span className="preview darkPreview"><Moon/></span><b>Тёмная</b>{theme==='dark'?'✓':''}</button><button className={'themeCard '+(theme==='light'?'selected':'')} onClick={()=>changeTheme('light')}><span className="preview lightPreview"><Sun/></span><b>Светлая</b>{theme==='light'?'✓':''}</button></div></section>
  :tab==='chats'?<><div className="search glass"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Поиск чатов и пользователей"/></div><div className="sectionTitle"><b>Недавние</b><button className="textButton"><Plus size={16}/> Новый чат</button></div><section className="chatList">{filtered.map(c=><button className="chatItem" key={c.id} onClick={()=>setActive(c)}><div className={'avatar '+c.color}>{c.group?<Users/>:c.name[0]}{c.online&&<i/>}</div><div className="chatInfo"><div className="line"><b>{c.name}</b><time>{c.time}</time></div><div className="line"><span>{c.message}</span>{c.unread>0&&<em>{c.unread}</em>}</div></div></button>)}{!filtered.length&&<p className="empty">Ничего не найдено</p>}</section></>
  :<section className="profile glass">{tab==='profile'?<><button className="profilePhotoButton" onClick={()=>photoInput.current?.click()} aria-label="Изменить фото профиля"><div className="profileLogo">{profilePhoto?<img src={profilePhoto} alt="Фото профиля"/>:'L'}</div><span className="photoCamera"><Camera size={17}/></span></button><input ref={photoInput} className="hiddenPhotoInput" type="file" accept="image/*" onChange={choosePhoto}/><h2>Профиль</h2><button className="changePhoto" onClick={()=>photoInput.current?.click()}><ImagePlus size={17}/> {profilePhoto?'Изменить фото':'Добавить фото профиля'}</button>{profilePhoto&&<button className="removePhoto" onClick={()=>{localStorage.removeItem('lumen-profile-photo');setProfilePhoto('')}}>Удалить фото</button>}</>:<><div className="profileLogo">L</div><h2>Контакты</h2></>}</section>}
  <nav className="nav glass"><button className={tab==='chats'&&!settings?'active':''} onClick={()=>{setTab('chats');setSettings(false)}}><MessageCircle/><span>Чаты</span></button><button className={tab==='contacts'&&!settings?'active':''} onClick={()=>{setTab('contacts');setSettings(false)}}><Users/><span>Контакты</span></button><button className={tab==='profile'&&!settings?'active':''} onClick={()=>{setTab('profile');setSettings(false)}}><Settings/><span>Профиль</span></button></nav>
 </>}
 </div></main>
}
createRoot(document.getElementById('root')).render(<App/>);
