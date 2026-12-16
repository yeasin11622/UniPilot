import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer
} from "recharts";


import { useEffect, useState } from "react";
import AITutor from "./components/AITutor.jsx";
import Courses from "./components/Courses";
import StudyPlanner from "./components/StudyPlanner";
import PracticeQuizzes from "./components/PracticeQuizzes";
import LearningAnalytics from "./components/LearningAnalytics";
import WorkloadAlerts from "./components/WorkloadAlerts";
import StudySessionTracker from "./components/StudySessionTracker";
import Login from "./components/Login";
import Register from "./components/Register";
import Profile from "./components/Profile";

import {
    getStudyTasks,
    createStudyTask,
    updateStudyTask,
    getCourses,
    getStudySessions
} from "./api.js";

import { getSavedUser, logoutUser } from "./api.js";
import{
    LayoutDashboard, BookOpen, Bot, UserRound, CalendarDays, Brain, ChartNoAxesCombined,
    Bell, Settings, Sparkles, Plus, CheckCircle2, Circle, Clock3, ArrowUpRight, Menu, LogOut
} from "lucide-react";


const links = [
    ['Dashboard',LayoutDashboard],
    ['AI Tutor',Bot],
    ['My Courses',BookOpen],
    ['Study Planner',CalendarDays],
    ['Practice Quizzes',Brain],
    ['Learning Analytics',ChartNoAxesCombined],
    ['Workload Alerts',Bell],
    ['Study Sessions',Clock3],
    ['Profile', UserRound],
    ['Settings',Settings]
];



export default function App(){
    const[active,setActive] = useState('Dashboard');
    const [menuOpen, setMenuOpen] = useState(false);
    const [user, setUser] = useState(() => getSavedUser());
    const [authMode, setAuthMode] = useState("login");
    const [tasks, setTasks] = useState([]);
    const [courses, setCourses] = useState([]);
    const [studySessions, setStudySessions] = useState([]);
    const [loadingTasks, setLoadingTasks] = useState(true);
    const [loadingSessions, setLoadingSessions] = useState(true);
    const [dashboardError, setDashboardError] = useState("");

    useEffect(() => {
    async function loadDashboardTasks() {
        try {
            setDashboardError("");
            setLoadingTasks(true);

            const result = await getStudyTasks();

            const todayTasks = result.filter((task) => {
                if (!task.scheduled_for) return false;

                return (
                    new Date(task.scheduled_for).toDateString() ===
                    new Date().toDateString()
                );
            });
            const courseData = await getCourses();
            setCourses(courseData);

            const sessionData = await getStudySessions();
            setStudySessions(sessionData);
            setLoadingSessions(false);

            setTasks(
                todayTasks.map((task) => ({
                    id: task.id,
                    title: task.title,
                    course: task.subject || "General",
                    time: task.scheduled_for
                        ? new Date(task.scheduled_for).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit"
                        })
                        : "",
                    done: task.status === "completed"
                }))
            );
        } catch (error) {
            if (
                error.message === "Invalid or expired token" ||
                error.message === "Authentication required"
            ) {
                logoutUser();
                setUser(null);
                return;
            }

            setDashboardError(error.message);
        } finally {
            setLoadingTasks(false);
            setLoadingSessions(false);
        }
    }

    if (user) {
        loadDashboardTasks();
    }
    }, [user]);

    const[adding,setAdding] = useState(false);
    const[value,setValue] = useState('');
    const done = tasks.filter(t=>t.done).length;

    const totalStudySeconds = studySessions.reduce(
        (total, session) => {
            if (session.ended_at) {
                return total + (Number(session.duration_seconds) || 0);
            }

            return total;
        },
        0
    );

    const totalStudyHours = (totalStudySeconds / 3600).toFixed(1);

    const studyDates = new Set(
    studySessions
        .filter((session) => session.ended_at)
        .map((session) => {
            const date = new Date(session.started_at);
            return [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, "0"),
                String(date.getDate()).padStart(2, "0")
            ].join("-");
        })
);

let studyStreak = 0;

const streakDate = new Date();
streakDate.setHours(0, 0, 0, 0);

if (!studyDates.has([
    streakDate.getFullYear(),
    String(streakDate.getMonth() + 1).padStart(2, "0"),
    String(streakDate.getDate()).padStart(2, "0")
].join("-"))) {
    streakDate.setDate(streakDate.getDate() - 1);
}

while (studyDates.has([
    streakDate.getFullYear(),
    String(streakDate.getMonth() + 1).padStart(2, "0"),
    String(streakDate.getDate()).padStart(2, "0")
].join("-"))) {
    studyStreak++;
    streakDate.setDate(streakDate.getDate() - 1);
}

    const weeklyStudyData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));

    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const seconds = studySessions.reduce((total, session) => {
        if (!session.ended_at) return total;

        const start = new Date(session.started_at);
        const end = new Date(session.ended_at);

        const overlapStart = Math.max(start.getTime(), date.getTime());
        const overlapEnd = Math.min(end.getTime(), nextDate.getTime());

        if (overlapEnd <= overlapStart) return total;

        return total + Math.floor(
            (overlapEnd - overlapStart) / 1000
        );
    }, 0);

    return {
        day: date.toLocaleDateString("en-US", {
            weekday: "short"
        }),
        hours: Number((seconds / 3600).toFixed(2))
    };
});

    async function toggleDashboardTask(id) {
    const task = tasks.find((item) => item.id === id);

    if (!task) return;

    const newStatus = task.done ? "pending" : "completed";

    try {
        setDashboardError("");

        await updateStudyTask(id, newStatus);

        setTasks((previous) =>
            previous.map((item) =>
                item.id === id
                    ? { ...item, done: !item.done }
                    : item
            )
        );
    } catch (error) {
        setDashboardError(error.message);
    }
}
    
    async function add(e) {
    e.preventDefault();

    if (!value.trim()) return;

    try {
        setDashboardError("");

        const today = new Date().toLocaleDateString("en-CA");

        const savedTask = await createStudyTask({
            title: value.trim(),
            subject: "Personal study task",
            dueDate: today,
            priority: "Medium"
        });

        setTasks((previous) => [
            ...previous,
            {
                id: savedTask.id,
                title: savedTask.title,
                course: savedTask.subject || "Personal study task",
                time: savedTask.scheduled_for
                    ? new Date(savedTask.scheduled_for).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit"
                    })
                    : "",
                done: savedTask.status === "completed"
            }
        ]);

        setValue("");
        setAdding(false);

    } catch (error) {
        setDashboardError(error.message);
    }
}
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
                    {menuOpen && (
                        <div
                            className='menu-backdrop'
                            onClick={() => setMenuOpen(false)}
                        />
                    )}
                    <aside className={'side' + (menuOpen ? ' open' : '')}>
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
                            onClick={()=>{setActive(name); setMenuOpen(false);}}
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
                                className='menubtn'
                                onClick={() => setMenuOpen(true)}
                            >
                                <Menu/>
                            </button>

                            <span>
                                Workspace　/　
                                <b>{active}</b>
                            </span>

                            <div className='user'>
                                {(user?.full_name || "S").charAt(0).toUpperCase()}
                            </div>
                        </header>
                        
                        <section 
                            className='content'>
                            <div 
                                className='eyebrow'>✦ YOUR STUDENT WORKSPACE
                            </div>

                            {active !== "My Courses" && (
                            <>
                                {!["AI Tutor", "Practice Quizzes", "Study Planner", "Learning Analytics", "Workload Alerts", "Study Sessions"].includes(active) && (
                                <h1>
                                    {active === "Dashboard"
                                    ? `Good to see you, ${user?.full_name || "Student"}`
                                    : active}
                                </h1>
                                )}

                                {!["Profile", "AI Tutor", "Practice Quizzes", "Study Planner", "Study Sessions"].includes(active) && (
                                    <p className="muted">
                                        {active === "Dashboard"
                                        ? "A little progress today goes a long way. Here is your learning snapshot."
                                        : "Your student workspace."}
                                    </p>
                                    )}
                            </>
                            )
                            }

                            
                            {
                              active === "AI Tutor" ? ( <AITutor /> ) 
                            : active === "My Courses" ? ( <Courses userId={user.id} /> ) 
                            : active === "Profile" ? ( <Profile user={user} /> ) 
                            : active === "Study Planner" ? ( <StudyPlanner /> ) 
                            : active === "Practice Quizzes" ? ( <PracticeQuizzes /> ) 
                            : active === "Learning Analytics" ? ( <LearningAnalytics /> )
                            : active === "Workload Alerts" ? ( <WorkloadAlerts /> )
                            : active === "Study Sessions" ? ( <StudySessionTracker /> )
                            : active === "Dashboard" ? <>
                            
                            <div 
                                className = 'stats'>{[
                                    ['Active courses', courses.length.toString(), 'Across this semester'],
                                    ['Course materials','—','PDF tracking not connected yet'],
                                    ['Tasks completed',`${done}/${tasks.length}`,'Today’s study tasks'],
                                    ['Study consistency', loadingSessions ? 'Loading...' : `${studyStreak} days`, 'Consecutive study-day streak']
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
                                    <article className="card">
                                        <div className="heading">
                                            <div>
                                                <h2>Today's focus</h2>
                                                <small>{done} of {tasks.length} tasks completed</small>
                                            </div>

                                            <button className="link" onClick={() => setAdding(true)}>
                                                <Plus size={15} /> Add task
                                            </button>
                                        </div>

                                        <div className="progress">
                                            <i style={{
                                                width: `${tasks.length ? (done / tasks.length) * 100 : 0}%`
                                            }} />
                                        </div>

                                        {loadingTasks ? (
                                            <p className="muted">Loading today's tasks...</p>
                                        ) : tasks.length === 0 ? (
                                            <p className="muted">
                                                No tasks scheduled for today. Add a task or plan ahead!
                                            </p>
                                        ) : (
                                            tasks.map((t) => (
                                                <div className="task" key={t.id}>
                                                    <button onClick={() => toggleDashboardTask(t.id)}>
                                                        {t.done ? (
                                                            <CheckCircle2 color="#55ad88" />
                                                        ) : (
                                                            <Circle color="#a8adbd" />
                                                        )}
                                                    </button>

                                                    <div>
                                                        <b className={t.done ? "strike" : ""}>
                                                            {t.title}
                                                        </b>
                                                        <small>{t.course}</small>
                                                    </div>

                                                    <time>
                                                        <Clock3 size={12} /> {t.time}
                                                    </time>
                                                </div>
                                            ))
                                        )}

                                        {adding && (
                                            <form className="addform" onSubmit={add}>
                                                <input
                                                    autoFocus
                                                    value={value}
                                                    onChange={(e) => setValue(e.target.value)}
                                                    placeholder="New study task"
                                                    required
                                                />
                                                <button type="submit">Add</button>
                                            </form>
                                        )}

                                        {dashboardError && (
                                            <p className="error-message">{dashboardError}</p>
                                        )}
                                    </article>
                                    
                                    <article className="card">
                                        <div className="heading">
                                            <div>
                                                <h2>Study activity</h2>
                                                <small>Your learning rhythm this week</small>
                                            </div>

                                            <b>
                                                {loadingSessions ? "Loading..." : `${totalStudyHours} hrs`}
                                            </b>
                                        </div>

                                        <div className="chart">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={weeklyStudyData}>
                                                    <XAxis dataKey="day" />
                                                    <YAxis />
                                                    <Tooltip />
                                                    <Area
                                                        type="monotone"
                                                        dataKey="hours"
                                                        stroke="#7564e8"
                                                        fill="#e9e5ff"
                                                        name="Study Hours"
                                                    />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>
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