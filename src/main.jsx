import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MessageCircle, Users, Settings, Search, Plus, Moon, Sun, ArrowLeft, Send, Paperclip, MoreHorizontal, CheckCheck } from 'lucide-react';
import './style.css';

const demoChats = [
 {id:1,name:'Александр',user:'@alex_777',message:'Увидимся сегодня?',time:'16:42',unread:2,color:'blue',online:true},
 {id:2,name:'Максим',user:'@maksim',message:'Отправил фотографию',time:'15:18',unread:0,color:'violet',online:true},
 {id:3,name:'Команда LUMEN',user:'@lumen_team',message:'Добро пожаловать!',time:'Вчера',unread:0,color:'green',group:true},
 {id:4,name:'Даниил',user:'@danik',message:'Хорошо, договорились',time:'Вчера',unread:0,color:'orange'}
];
function App(){
 const [theme,setTheme]=useState(localStorage.getItem('lumen-theme')||'dark');
 const [tab,setTab]=useState('chats'),[query,setQuery]=useState(''),[active,setActive]=useState(null);
 const [message,setMessage]=useState(''),[sent,setSent]=useState({}),[settings,setSettings]=useState(false);
 const filtered=demoChats.filter(c=>(c.name+c.user+c.message).toLowerCase().includes(query.toLowerCase()));
 const changeTheme=t=>{setTheme(t);localStorage.setItem('lumen-theme',t)};
 const send=()=>{if(!message.trim()||!active)return;setSent(p=>({...p,[active.id]:[...(p[active.id]||[]),message.trim()]}));setMessage('')};
 return <main className={theme}><div className="shell">
 {active?<section className="conversation">
  <header className="chatHeader glass"><button className="icon" onClick={()=>setActive(null)}><ArrowLeft/></button><div className={'avatar '+active.color}>{active.name[0]}</div><div className="heading"><b>{active.name}</b><span>{active.online?'в сети':active.user}</span></div><button className="icon"><MoreHorizontal/></button></header>
  <div className="messages"><div className="day">Сегодня</div><div className="bubble received">Привет! Это демо-чат LUMEN.<small>16:40</small></div>{(sent[active.id]||[]).map((m,i)=><div className="bubble outgoing" key={i}>{m}<small>Сейчас <CheckCheck size={13}/></small></div>)}</div>
  <form className="composer glass" onSubmit={e=>{e.preventDefault();send()}}><button type="button" className="icon"><Paperclip/></button><input value={message} onChange={e=>setMessage(e.target.value)} placeholder="Сообщение..."/><button className="send" type="submit"><Send size={18}/></button></form>
 </section>:<>
  <header className="top"><div className="brand"><div className="logo">L</div><div><h1>{settings?'Настройки':tab==='chats'?'Сообщения':tab==='contacts'?'Контакты':'Профиль'}</h1><p>{settings?'Настрой приложение под себя':'Твой круг общения'}</p></div></div><button className="icon glass" onClick={()=>setSettings(!settings)}><Settings/></button></header>
  {settings?<section className="settings"><h2>Внешний вид</h2><p className="muted">Выбери оформление LUMEN</p><div className="themes"><button className={'themeCard '+(theme==='dark'?'selected':'')} onClick={()=>changeTheme('dark')}><span className="preview darkPreview"><Moon/></span><b>Тёмная</b>{theme==='dark'?'✓':''}</button><button className={'themeCard '+(theme==='light'?'selected':'')} onClick={()=>changeTheme('light')}><span className="preview lightPreview"><Sun/></span><b>Светлая</b>{theme==='light'?'✓':''}</button></div><div className="settingRow"><div><b>Liquid Glass</b><span>Стеклянные панели и мягкое свечение</span></div><span className="on">Включено</span></div><div className="settingRow"><div><b>О приложении</b><span>LUMEN · версия 1.0.0</span></div></div></section>
  :tab==='chats'?<><div className="search glass"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Поиск чатов и пользователей"/></div><div className="sectionTitle"><b>Недавние</b><button className="textButton"><Plus size={16}/> Новый чат</button></div><section className="chatList">{filtered.map(c=><button className="chatItem" key={c.id} onClick={()=>setActive(c)}><div className={'avatar '+c.color}>{c.group?<Users/>:c.name[0]}{c.online&&<i/>}</div><div className="chatInfo"><div className="line"><b>{c.name}</b><time>{c.time}</time></div><div className="line"><span>{c.message}</span>{c.unread>0&&<em>{c.unread}</em>}</div></div></button>)}{!filtered.length&&<p className="empty">Ничего не найдено</p>}</section></>
  :<section className="profile glass"><div className="profileLogo">L</div><h2>{tab==='contacts'?'Контакты':'Твой профиль'}</h2><p className="muted">{tab==='contacts'?'Поиск пользователей появится после подключения сервера.':'@username'}</p></section>}
  <nav className="nav glass"><button className={tab==='chats'&&!settings?'active':''} onClick={()=>{setTab('chats');setSettings(false)}}><MessageCircle/><span>Чаты</span></button><button className={tab==='contacts'&&!settings?'active':''} onClick={()=>{setTab('contacts');setSettings(false)}}><Users/><span>Контакты</span></button><button className={tab==='profile'&&!settings?'active':''} onClick={()=>{setTab('profile');setSettings(false)}}><Settings/><span>Профиль</span></button></nav>
 </>}
 </div></main>
}
createRoot(document.getElementById('root')).render(<App/>);