import {useState} from "react";
import AITutor from "./components/AITutor.jsx";
import Courses from "./components/Courses";
import StudyPlanner from "./components/StudyPlanner";
import Login from "./components/Login";
import Register from "./components/Register";
import Profile from "./components/Profile";

import { getSavedUser, logoutUser } from "./api.js";
import{
    LayoutDashboard, BookOpen, Bot, UserRound, CalendarDays, Brain, ChartNoAxesCombined,
    Bell, Settings, Sparkles, Plus, CheckCircle2, Circle, Clock3, ArrowUpRight, Menu, LogOut
} from "lucide-react";
import{
    AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer
} from "recharts";

const links = [
    ['Dashboard',LayoutDashboard],
    ['AI Tutor',Bot],
    ['My Courses',BookOpen],
    ['Study Planner',CalendarDays],
    ['Practice Quizzes',Brain],
    ['Learning Analytics',ChartNoAxesCombined],
    ['Workload Alerts',Bell],
    ['Profile', UserRound],
    ['Settings',Settings]
];

const data = [
    {day:'Mon',hours:2},
    {day:'Tue',hours:3},
    {day:'Wed',hours:1.8},
    {day:'Thu',hours:3.8},
    {day:'Fri',hours:2.7},
    {day:'Sat',hours:4.2},
    {day:'Sun',hours:2.9}
];

export default function App(){
    const[active,setActive] = useState('Dashboard');
    const [user, setUser] = useState(() => getSavedUser());
    const [authMode, setAuthMode] = useState("login");
    const[tasks,setTasks] = useState([
        {
            id:1,
            title:'Review Database Normalization',
            course:'CSE 311 · Database Systems',
            time:'09:00 AM',done:true},
        {
            id:2,
            title:'Practice React components',
            course:'CSE 482 · Web Technologies',
            time:'11:30 AM',done:false},
        {
            id:3,
            title:'Read Software Testing lecture 04',
            course:'CSE 327 · Software Engineering',
            time:'02:00 PM',done:false
    }]);
    const[adding,setAdding] = useState(false);
    const[value,setValue] = useState('');
    const done = tasks.filter(t=>t.done).length;
    
    function add(e){
        e.preventDefault();
        if
        (!value.trim())
        return;
        setTasks([...tasks,
            {
                id:Date.now(),
                title:value,
                course:'Personal study task',
                time:'05:00 PM',
                done:false
            }]);
            setValue('');
            setAdding(false)}
            if (!user) {
                return authMode === "login" ? (
                    <Login
                        onLogin={setUser}
                        onSwitch={() => setAuthMode("register")}
                    />
                ) : (
                    <Register
                        onLogin={setUser}
                        onSwitch={() => setAuthMode("login")}
                    />
                );
            }

            return (
                <div className='shell'>
                    <aside className='side'>
                        <div className='brand'>
                            <span className='logo'>
                                <Sparkles size={19}/>
                            </span>uni<span>pilot</span>
                        </div>

                        <small className = 'caption'>WORKSPACE</small>
                        {
                        links.map(([name,Icon])=>
                        <button 
                            className = {'nav '+(active===name?'selected':'')} 
                            onClick={()=>setActive(name)} 
                            key={name}
                        >
                            <Icon size={18}/>
                            {name}
                        </button>)
                        }
                        <div className='sidebottom'>
                            <b>YOUR STUDY SPACE</b>
                            <p>Small steps make big progress.</p>

                            <div className='avatar'>
                                {(user?.full_name || "S").charAt(0).toUpperCase()}
                            </div>
                            {user?.full_name || "Student"}
                            <button
                                className="logout-btn"
                                onClick={() => {
                                    logoutUser();
                                    setUser(null);
                                    setAuthMode("login");
                                }}
                            >
                                <LogOut size={16} />
                                Logout
                            </button>
                        </div>
                        
                    </aside>
                    
                    <main>
                        <header>
                            <button 
                                className='menubtn'>
                                <Menu/>
                            </button>

                            <span>
                                Workspace　/　
                                <b>{active}</b>
                            </span>

                            <div 
                                className='user'>Y
                            </div>
                        </header>
                        
                        <section 
                            className='content'>
                            <div 
                                className='eyebrow'>✦ YOUR STUDENT WORKSPACE
                            </div>

                            {active !== "My Courses" && (
                            <>
                                <h1>
                                {active === "Dashboard" ? `Good to see you, ${user?.full_name || "Student"}` : active}
                                </h1>

                                {active !== "Profile" && active !== "AI Tutor" && (
                                    <p className="muted">
                                        {active === "Dashboard"
                                        ? "A little progress today goes a long way. Here is your learning snapshot."
                                        : "Your student workspace."}
                                    </p>
                                )}
                            </>
                            )
                            }

                            
                            {active === "AI Tutor" ? (
                                <AITutor /> ) : active === "My Courses" ? (
                                <Courses userId={user.id} /> ) : active === "Profile" ? (
                                <Profile user={user} /> ) : active === "Study Planner" ? (
                                <StudyPlanner /> ) : active === "Dashboard" ? <>
                            
                            <div 
                                className = 'stats'>{[
                                    ['Active courses','03','Across this semester'],
                                    ['Course materials','36','PDFs & lecture notes'],
                                    ['Tasks completed',`${done}/${tasks.length}`,'Today’s study tasks'],
                                    ['Study consistency','5 days','Keep your momentum']
                                ].map(x=>
                                    <article className='card stat' key={x[0]}>
                                    <small>{x[0]}</small>
                                    <strong>{x[1]}</strong>
                                    <span>{x[2]}</span>
                                    </article>)
                                }
                                    
                            </div>
                            
                            <div 
                                className='columns'>
                                    <article className='card'>
                                        <div 
                                            className='heading'>
                                                <div>
                                                    <h2>Study activity</h2>
                                                    <small>Your learning rhythm this week</small>
                                                </div>

                                                <b>20.7 hrs</b>
                                        </div>
                                        
                                        <div 
                                            className='chart'>
                                                <ResponsiveContainer width='100%' height='100%'>
                                                    <AreaChart data={data}>
                                                        <XAxis dataKey='day'/>
                                                        <YAxis/>
                                                        <Tooltip/>
                                                        <Area dataKey='hours' stroke='#7564e8' fill='#e9e5ff'/>
                                                    </AreaChart>
                                                </ResponsiveContainer>
                                        </div>
                                    </article>
                                    
                                    <article className='card'>
                                        <div 
                                            className='heading'>
                                            <div>
                                                <h2>Today’s focus</h2>
                                                <small>{done} of {tasks.length} tasks completed</small>
                                            </div>
                                            
                                            <button className='link' onClick={()=>setAdding(true)}>
                                                <Plus size={15}/> Add task
                                            </button>

                                        </div>
                                        
                                        <div 
                                            className='progress'>
                                                <i style={{width:`${done/tasks.length*100}%`}}/>
                                        </div>
                                        
                                        {tasks.map(t=>
                                        
                                        <div 
                                            className='task' key={t.id}>
                                                <button 
                                                    onClick={()=>setTasks(tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x))}>
                                                        {t.done?
                                                            <CheckCircle2 color='#55ad88'/>:
                                                            <Circle color='#a8adbd'/>
                                                        }
                                                </button>
                                                
                                                <div>
                                                    <b className={t.done?'strike':''}>{t.title}</b>
                                                    <small>{t.course}</small>
                                                </div>
                                                
                                                <time>
                                                    <Clock3 size={12}/>{t.time}
                                                </time>
                                        </div>
                                        )
                                        }
                                        
                                        {adding&&
                                            <form className='addform' onSubmit={add}>
                                                <input 
                                                    autoFocus value={value} 
                                                    onChange={e=>setValue(e.target.value)} 
                                                    placeholder='New study task' required/>
                                            
                                            <button>Add</button>
                                            </form>
                                        }
                                    </article>
                            </div>

                                <article className='card next'>
                                    <Sparkles color='#7564e8'/>
                                        <div>
                                            <h2>Your next step</h2>
                                            <p>Organize lecture materials, plan your week, and use practice quizzes to discover what needs more attention.</p>
                                        </div>
                                        
                                        <button 
                                            onClick={()=>setActive('AI Tutor')}>Explore AI Tutor <ArrowUpRight size={15}/>
                                        </button>
                                </article></>:
                                
                                <article className='card empty'>
                                        <Sparkles size={30}/>
                                        <h2>{active} is coming in a future milestone</h2>
                                        <p>Navigation is working. We will implement this module with real functionality in sequence.</p>
                                        
                                        <button 
                                            onClick={()=>setActive('Dashboard')}>Back to dashboard</button>
                                </article>}
                        </section>
                    </main>
                </div>
            );
            }