import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import {
  LayoutDashboard, CalendarPlus, CalendarDays, History, FlaskConical, Monitor,
  Clock3, CheckCircle2, Wrench, BarChart3, Users, Building2, UserCircle,
  LogOut, Menu, Search, Bell, ChevronRight
} from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import './App.css';

axios.defaults.baseURL = import.meta.env.VITE_API_URL || '';

const icons = {
  Dashboard: LayoutDashboard, 'Book Laboratory': CalendarPlus, 'My Bookings': CalendarDays,
  'Booking History': History, 'Laboratory Management': FlaskConical, 'Computer Management': Monitor,
  'Schedule Management': Clock3, 'Faculty Approvals': CheckCircle2, 'Equipment Management': Wrench,
  Maintenance: Wrench, 'Reports and Analytics': BarChart3, 'User Management': Users,
  'Department Management': Building2, Profile: UserCircle
};

function api(path, options = {}) {
  const token = localStorage.getItem('labslot_token');
  return axios({ url: path, ...options, headers: { ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
}

const adminEndpoints={departments:'/api/departments',labs:'/api/labs',computers:'/api/computers',users:'/api/users',equipment:'/api/equipment',maintenance:'/api/maintenance'};

function Login({ onLogin }) {
  const [mode,setMode]=useState('login');
  const [form,setForm]=useState({email:'',password:'',name:'',usn:'',departmentId:'1',phone:''});
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const submit=async(e)=>{
    e.preventDefault();setLoading(true);setError('');
    try{
      const path=mode==='login'?'/api/auth/login':'/api/auth/register';
      const payload=mode==='login'?{email:form.email,password:form.password}:form;
      const {data}=await api(path,{method:'POST',data:payload});
      localStorage.setItem('labslot_token',data.data.token);
      onLogin(data.data.user);
    }catch(err){setError(err.response?.data?.message||'Unable to connect to the server');}
    finally{setLoading(false);}
  };
  return <div className="login-shell">
    <div className="login-brand">
      <div className="brand-mark"><FlaskConical size={30}/></div>
      <h1>LabSlot</h1><p>Smart College Laboratory Booking</p>
      <div className="brand-note"><strong>Demo access</strong><span>admin@labslot.edu / LabSlot@123</span><span>kavya.n@labslot.edu / LabSlot@123</span><span>1DS23CS001@labslot.edu / LabSlot@123</span></div>
    </div>
    <div className="login-panel">
      <form className="login-card" onSubmit={submit}>
        <div className="login-heading"><h2>{mode==='login'?'Welcome back':'Student registration'}</h2><p>{mode==='login'?'Sign in to manage laboratory bookings':'Create your student account'}</p></div>
        {error&&<div className="alert alert-danger py-2">{error}</div>}
        {mode==='register'&&<>
          <label>Full name<input className="form-control" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
          <label>USN<input className="form-control" required value={form.usn} onChange={e=>setForm({...form,usn:e.target.value})}/></label>
          <label>Department<select className="form-select" value={form.departmentId} onChange={e=>setForm({...form,departmentId:e.target.value})}><option value="1">Computer Science</option><option value="2">Electronics</option><option value="3">Mechanical Engineering</option><option value="4">Information Science</option></select></label>
          <label>Phone (optional)<input className="form-control" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
        </>}
        <label>Email address<input type="email" className="form-control" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
        <label>Password<input type="password" className="form-control" required minLength={8} value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>
        <button className="primary-btn w-100" disabled={loading}>{loading?'Please wait...':mode==='login'?'Sign in':'Create account'} <ChevronRight size={17}/></button>
        <button type="button" className="link-btn" onClick={()=>setMode(mode==='login'?'register':'login')}>{mode==='login'?'Register as a student':'Already have an account? Sign in'}</button>
      </form>
    </div>
  </div>
}

function StatCard({title,value,color='navy',icon:Icon}) {
  return <div className="stat-card"><div><span>{title}</span><strong>{value ?? 0}</strong></div><div className={`stat-icon ${color}`}>{Icon&&<Icon size={20}/>}</div></div>;
}

function EmptyState({title='No records found',text='There is no data to display yet.'}) {
  return <div className="empty-state"><CalendarDays size={34}/><h3>{title}</h3><p>{text}</p></div>;
}

function Dashboard({role}) {
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  useEffect(()=>{api('/api/reports/dashboard').then(r=>setData(r.data.data)).catch(e=>setError(e.response?.data?.message||'Unable to load dashboard'));},[]);
  if(error)return <div className="alert alert-danger">{error}</div>;
  if(!data)return <div className="loading">Loading dashboard...</div>;
  const chartColors=['#12304a','#159a9c','#f0a15b','#718096','#805ad5'];
  return <>
    <div className="page-heading"><div><h1>{role==='STUDENT'?'Student dashboard':role==='FACULTY'?'Faculty dashboard':'Administration dashboard'}</h1><p>{role==='STUDENT'?'Overview of your laboratory bookings':role==='FACULTY'?'Review requests and monitor laboratory activity':'Manage departments, resources and college operations'}</p></div></div>
    {role==='STUDENT'?<div className="stats-grid">
      <StatCard title="Total bookings" value={data.totalBookings} icon={CalendarDays}/>
      <StatCard title="Pending" value={data.pending} color="amber" icon={Clock3}/>
      <StatCard title="Approved" value={data.approved} color="teal" icon={CheckCircle2}/>
      <StatCard title="Rejected" value={data.rejected} color="red" icon={History}/>
    </div>:<div className="stats-grid">
      <StatCard title="Total users" value={data.totalUsers} icon={Users}/>
      <StatCard title="Laboratories" value={data.totalLabs} color="teal" icon={FlaskConical}/>
      <StatCard title="Computers" value={data.totalComputers} color="amber" icon={Monitor}/>
      <StatCard title="Active requests" value={data.pending} color="red" icon={CheckCircle2}/>
    </div>}
    <div className="chart-grid">
      <div className="panel"><div className="panel-header"><div><h2>Monthly booking trends</h2><p>Last six months</p></div></div>
        {data.monthly?.length?<div className="chart"><ResponsiveContainer><BarChart data={data.monthly}><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="value" fill="#159a9c" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>:<EmptyState/>}
      </div>
      <div className="panel"><div className="panel-header"><div><h2>Booking status</h2><p>Current distribution</p></div></div>
        {data.status?.length?<div className="chart pie"><ResponsiveContainer><PieChart><Pie data={data.status} dataKey="value" nameKey="name" innerRadius={55} outerRadius={82}>{data.status.map((_,i)=><Cell key={i} fill={chartColors[i%chartColors.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div>:<EmptyState/>}
      </div>
    </div>
    {role==='ADMIN'&&<div className="panel mt-3"><div className="panel-header"><div><h2>Department-wise bookings</h2><p>Booking volume by department</p></div></div>{data.departmentWise?.length?<div className="chart"><ResponsiveContainer><BarChart data={data.departmentWise} layout="vertical"><XAxis type="number"/><YAxis type="category" dataKey="name" width={110}/><Tooltip/><Bar dataKey="value" fill="#12304a" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer></div>:<EmptyState/>}</div>}
  </>
}

function BookLaboratory() {
  const [labs,setLabs]=useState([]),[schedules,setSchedules]=useState([]),[purposes,setPurposes]=useState([]);
  const [selected,setSelected]=useState(''),[schedule,setSchedule]=useState(''),[purpose,setPurpose]=useState('');
  const [date,setDate]=useState(()=>new Date().toISOString().slice(0,10)),[message,setMessage]=useState('');
  useEffect(()=>{Promise.all([api('/api/labs'),api('/api/booking-purposes')]).then(([l,p])=>{setLabs(l.data.data);setPurposes(p.data.data);}).catch(()=>setMessage('Unable to load booking resources'));},[]);
  useEffect(()=>{if(!selected)return;api(`/api/labs/${selected}/schedules?date=${date}`).then(r=>setSchedules(r.data.data)).catch(()=>setSchedules([]));},[selected,date]);
  const submit=async(e)=>{e.preventDefault();setMessage('');
    try{await api('/api/bookings',{method:'POST',data:{scheduleId:Number(schedule),purposeId:Number(purpose)}});setMessage('Booking request submitted successfully.');setSchedule('');}
    catch(err){setMessage(err.response?.data?.message||'Booking could not be submitted');}
  };
  return <><div className="page-heading"><div><h1>Book Laboratory</h1><p>Choose an active lab session and submit a request</p></div></div>
    <div className="panel form-panel">{message&&<div className={`alert ${message.includes('successfully')?'alert-success':'alert-danger'} py-2`}>{message}</div>}
      <form onSubmit={submit} className="booking-form">
        <label>Laboratory<select className="form-select" required value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select laboratory</option>{labs.filter(l=>l.status==='ACTIVE').map(l=><option key={l.lab_id} value={l.lab_id}>{l.lab_name} — {l.location}</option>)}</select></label>
        <label>Date<input type="date" className="form-control" required min={date} value={date} onChange={e=>setDate(e.target.value)}/></label>
        <label>Available session<select className="form-select" required value={schedule} onChange={e=>setSchedule(e.target.value)}><option value="">Select a time slot</option>{schedules.filter(s=>s.schedule_status==='ACTIVE').map(s=><option key={s.schedule_id} value={s.schedule_id}>{s.slot_name} · {String(s.start_time).slice(0,5)}–{String(s.end_time).slice(0,5)}</option>)}</select></label>
        <label>Booking purpose<select className="form-select" required value={purpose} onChange={e=>setPurpose(e.target.value)}><option value="">Select purpose</option>{purposes.map(p=><option key={p.purpose_id} value={p.purpose_id}>{p.purpose_name}</option>)}</select></label>
        <button className="primary-btn" disabled={!schedule||!purpose}>Submit booking <ChevronRight size={17}/></button>
      </form>
    </div>
  </>
}

function BookingTable({faculty=false,all=false}) {
  const [rows,setRows]=useState([]),[error,setError]=useState('');
  const load=useCallback(()=>{
    const endpoint=faculty?'/api/approvals/pending':all?'/api/bookings':'/api/bookings/my';
    return api(endpoint).then(r=>setRows(r.data.data)).catch(e=>setError(e.response?.data?.message||'Unable to load bookings'));
  },[faculty,all]);
  useEffect(()=>{load();},[load]);
  const decide=async(id,decision)=>{const remarks=window.prompt(`Remarks for ${decision.toLowerCase()}`)||'';try{await api(`/api/approvals/${id}`,{method:'PATCH',data:{decision,remarks}});load();}catch(e){setError(e.response?.data?.message||'Decision failed');}};
  const cancel=async id=>{if(!window.confirm('Cancel this booking?'))return;try{await api(`/api/bookings/${id}/cancel`,{method:'PATCH',data:{reason:'Cancelled by student'}});load();}catch(e){setError(e.response?.data?.message||'Cancellation failed');}};
  return <><div className="page-heading"><div><h1>{faculty?'Pending approvals':all?'All bookings':'My bookings'}</h1><p>{faculty?'Review and respond to student requests':all?'View all laboratory bookings':'View and manage your booking requests'}</p></div></div>
    {error&&<div className="alert alert-danger">{error}</div>}
    <div className="panel table-panel">{rows.length?<div className="table-responsive"><table><thead><tr>{faculty?<><th>Student</th><th>USN</th><th>Lab</th><th>Session</th><th>Purpose</th><th>Action</th></>:<><th>Lab</th><th>Date</th><th>Session</th><th>Purpose</th><th>Status</th>{!all&&<th>Action</th>}</>}</tr></thead><tbody>{rows.map(r=><tr key={r.booking_id}>{faculty?<><td><strong>{r.name||r.student_name}</strong><small>{r.department_name}</small></td><td>{r.USN}</td><td>{r.lab_name}</td><td>{r.schedule_date} · {String(r.start_time).slice(0,5)}</td><td>{r.purpose_name}</td><td><button className="table-btn approve" onClick={()=>decide(r.booking_id,'APPROVED')}>Approve</button><button className="table-btn reject" onClick={()=>decide(r.booking_id,'REJECTED')}>Reject</button></td></>:<><td>{r.lab_name}<small>{r.location}</small></td><td>{r.schedule_date}</td><td>{r.slot_name}</td><td>{r.purpose_name}</td><td><span className={`status ${r.booking_status.toLowerCase()}`}>{r.booking_status}</span></td>{!all&&<td>{['PENDING','APPROVED'].includes(r.booking_status)&&<button className="table-btn reject" onClick={()=>cancel(r.booking_id)}>Cancel</button>}</td>}</>}</tr>)}</tbody></table></div>:<EmptyState title={faculty?'No pending requests':all?'No bookings found':'No bookings yet'} text={faculty?'All student requests have been reviewed.':all?'No laboratory bookings have been recorded.':'Submit a laboratory booking to get started.'}/>}</div>
  </>;
}

function ApprovalHistory() {
  const [rows,setRows]=useState([]),[error,setError]=useState('');
  useEffect(()=>{api('/api/approvals/history').then(r=>setRows(r.data.data)).catch(e=>setError(e.response?.data?.message||'Unable to load approval history'));},[]);
  return <><div className="page-heading"><div><h1>Approval history</h1><p>Review decisions and remarks</p></div></div>{error&&<div className="alert alert-danger">{error}</div>}<div className="panel table-panel">{rows.length?<div className="table-responsive"><table><thead><tr><th>Booking</th><th>Student</th><th>Decision</th><th>Remarks</th><th>Faculty</th><th>Reviewed</th></tr></thead><tbody>{rows.map(r=><tr key={r.approval_id}><td>#{r.booking_id}</td><td>{r.student_name}</td><td><span className={`status ${r.decision==='APPROVED'?'approved':'cancelled'}`}>{r.decision}</span></td><td>{r.remarks||'—'}</td><td>{r.faculty_name}</td><td>{r.reviewed_at}</td></tr>)}</tbody></table></div>:<EmptyState title="No approval history" text="No decisions have been recorded yet."/>}</div></>;
}

function AdminList({kind}) {
  const [rows,setRows]=useState([]),[notice,setNotice]=useState(''),[search,setSearch]=useState('');
  useEffect(()=>{api(adminEndpoints[kind]).then(r=>setRows(r.data.data)).catch(e=>setNotice(e.response?.data?.message||'Unable to load records'));},[kind]);
  const title=kind==='departments'?'Departments':kind==='labs'?'Laboratories':kind==='computers'?'Computers':kind==='users'?'Users':kind==='equipment'?'Equipment':'Maintenance';
  const add=async()=>{
    if(kind==='departments'){const name=window.prompt('Department name');const code=window.prompt('Department code');if(name&&code)try{await api('/api/departments',{method:'POST',data:{departmentName:name,departmentCode:code}});setNotice('Department created');window.location.reload();}catch(e){setNotice(e.response?.data?.message||'Create failed');}}
    else if(kind==='labs'){const name=window.prompt('Laboratory name');const code=window.prompt('Laboratory code');const location=window.prompt('Location');const capacity=window.prompt('Capacity','30');const departmentId=window.prompt('Department ID','1');if(name&&code&&location&&capacity&&departmentId)try{await api('/api/labs',{method:'POST',data:{labName:name,labCode:code,location,capacity:Number(capacity),departmentId:Number(departmentId),status:'ACTIVE'}});setNotice('Laboratory created');window.location.reload();}catch(e){setNotice(e.response?.data?.message||'Create failed');}}
    else if(kind==='equipment'){const name=window.prompt('Equipment name');const category=window.prompt('Category','Networking');if(name&&category)try{await api('/api/equipment',{method:'POST',data:{equipmentName:name,category}});setNotice('Equipment created');window.location.reload();}catch(e){setNotice(e.response?.data?.message||'Create failed');}}
    else if(kind==='computers'){const labId=window.prompt('Laboratory ID','1');const asset=window.prompt('Asset tag');const number=window.prompt('Computer number');if(labId&&asset&&number)try{await api('/api/computers',{method:'POST',data:{labId:Number(labId),assetTag:asset,computerNumber:number,status:'AVAILABLE'}});setNotice('Computer created');window.location.reload();}catch(e){setNotice(e.response?.data?.message||'Create failed');}}
    else if(kind==='maintenance'){const computerId=window.prompt('Computer ID','1');const issue=window.prompt('Problem description');if(computerId&&issue)try{await api('/api/maintenance',{method:'POST',data:{computerId:Number(computerId),issueDescription:issue,status:'REPORTED'}});setNotice('Maintenance reported');window.location.reload();}catch(e){setNotice(e.response?.data?.message||'Report failed');}}
    else if(kind==='users'){
      const name=window.prompt('Faculty name');
      const email=window.prompt('Faculty email');
      const password=window.prompt('Temporary password','LabSlot@123');
      const staffCode=window.prompt('Staff code');
      const departmentId=window.prompt('Department ID','1');
      if(name&&email&&password&&staffCode&&departmentId)try{
        await api('/api/users/faculty',{method:'POST',data:{name,email,password,staffCode,departmentId:Number(departmentId)}});
        setNotice('Faculty account created');
        window.location.reload();
      }catch(e){setNotice(e.response?.data?.message||'Faculty creation failed');}
    }
  };
  const visibleFields=kind==='departments'?['department_name','department_code']:kind==='labs'?['lab_name','lab_code','location','capacity','status']:kind==='computers'?['asset_tag','computer_number','lab_name','operating_system','status']:kind==='users'?['name','email','role','USN','staff_code','department_name','account_status']:kind==='equipment'?['equipment_name','category','description']:['issue_description','maintenance_status','reported_date','lab_name','asset_tag'];
  const edit=async(row)=>{
    if(kind==='departments'){
      const name=window.prompt('Department name',row.department_name);const code=window.prompt('Department code',row.department_code);
      if(name&&code)try{await api(`/api/departments/${row.department_id}`,{method:'PUT',data:{departmentName:name,departmentCode:code,description:''}});setNotice('Department updated');window.location.reload();}catch(e){setNotice(e.response?.data?.message||'Update failed');}
    }else if(kind==='labs'){
      const capacity=window.prompt('Capacity',String(row.capacity));const status=window.prompt('Status: ACTIVE or INACTIVE',row.status);
      if(capacity&&status)try{await api(`/api/labs/${row.lab_id}`,{method:'PUT',data:{labName:row.lab_name,labCode:row.lab_code,location:row.location,capacity:Number(capacity),description:row.description||'',departmentId:row.department_id,status}});setNotice('Laboratory updated');window.location.reload();}catch(e){setNotice(e.response?.data?.message||'Update failed');}
    }else if(kind==='computers'){
      const status=window.prompt('Status: AVAILABLE, MAINTENANCE or OUT_OF_SERVICE',row.status);
      if(status)try{await api(`/api/computers/${row.computer_id}/status`,{method:'PATCH',data:{status}});setNotice('Computer status updated');window.location.reload();}catch(e){setNotice(e.response?.data?.message||'Update failed');}
    }else if(kind==='users'){
      const status=window.prompt('Account status: ACTIVE or INACTIVE',row.account_status);
      const departmentId=window.prompt('Department ID',String(row.department_id||''));
      if(status)try{
        await api(`/api/users/${row.user_id}`,{method:'PUT',data:{name:row.name,email:row.email,phone:row.phone||'',departmentId:departmentId?Number(departmentId):null}});
        await api(`/api/users/${row.user_id}/status`,{method:'PATCH',data:{accountStatus:status}});
        setNotice('User account updated');
        window.location.reload();
      }catch(e){setNotice(e.response?.data?.message||'Update failed');}
    }else if(kind==='equipment'){
      const name=window.prompt('Equipment name',row.equipment_name);const category=window.prompt('Category',row.category);
      if(name&&category)try{await api(`/api/equipment/${row.equipment_id}`,{method:'PUT',data:{equipmentName:name,category,description:row.description||''}});setNotice('Equipment updated');window.location.reload();}catch(e){setNotice(e.response?.data?.message||'Update failed');}
    }else if(kind==='maintenance'){
      const status=window.prompt('Status: REPORTED, IN_PROGRESS, RESOLVED or CLOSED',row.maintenance_status);
      if(status)try{await api(`/api/maintenance/${row.maintenance_id}`,{method:'PUT',data:{status,remarks:row.remarks||''}});setNotice('Maintenance updated');window.location.reload();}catch(e){setNotice(e.response?.data?.message||'Update failed');}
    }
  };
  const remove=async row=>{
    if(!window.confirm(`Delete this ${kind==='departments'?'department':'laboratory'}?`))return;
    try{
      const endpoint=kind==='departments'?`/api/departments/${row.department_id}`:`/api/labs/${row.lab_id}`;
      await api(endpoint,{method:'DELETE'});
      setNotice(kind==='departments'?'Department deleted':'Laboratory deleted');
      window.location.reload();
    }catch(e){setNotice(e.response?.data?.message||'Delete failed');}
  };
  const assignEquipment=async()=>{
    const labId=window.prompt('Laboratory ID','1');
    const equipmentId=window.prompt('Equipment ID','1');
    const quantity=window.prompt('Quantity','1');
    if(labId&&equipmentId&&quantity)try{
      await api('/api/lab-equipment',{method:'POST',data:{labId:Number(labId),equipmentId:Number(equipmentId),quantity:Number(quantity),condition:'GOOD'}});
      setNotice('Equipment assigned');
      window.location.reload();
    }catch(e){setNotice(e.response?.data?.message||'Assignment failed');}
  };
  const filtered=rows.filter(r=>visibleFields.some(f=>String(r[f]??'').toLowerCase().includes(search.toLowerCase())));
  const formatCell=(kindField,value)=>{
    if(kind==='users'&&kindField==='department_name')return value||'Not assigned';
    if(kind==='users'&&kindField==='USN')return value||'—';
    if(kind==='users'&&kindField==='staff_code')return value||'—';
    if(kind==='users'&&kindField==='account_status')return <span className={`status ${value==='ACTIVE'?'approved':'cancelled'}`}>{value}</span>;
    if(kind==='users'&&kindField==='role')return <span className="role-badge">{value}</span>;
    if(['labs','computers','maintenance','schedules'].includes(kind)&&kindField==='status')return <span className={`status ${value==='ACTIVE'||value==='AVAILABLE'?'approved':'cancelled'}`}>{value}</span>;
    return value??'—';
  };
  return <><div className="page-heading"><div><h1>{title}</h1><p>{kind==='users'?'Manage account access and faculty/staff assignments':'Search and manage college resources'}</p></div><div className="d-flex gap-2">{kind==='equipment'&&<button className="primary-btn" onClick={assignEquipment}>Assign equipment</button>}{['departments','labs','computers','equipment','maintenance','users'].includes(kind)&&<button className="primary-btn" onClick={add}>{kind==='equipment'?'Add equipment':kind==='users'?'Create faculty':'Add new'}</button>}</div></div>{notice&&<div className="alert alert-info">{notice}</div>}<div className="panel table-panel"><div className="table-search"><input className="form-control" placeholder={`Search ${title.toLowerCase()}`} value={search} onChange={e=>setSearch(e.target.value)}/></div>{filtered.length?<div className="table-responsive"><table><thead><tr>{visibleFields.map(f=><th key={f}>{f==='account_status'?'Account status':f==='USN'?'USN':f==='staff_code'?'Staff code':f.replaceAll('_',' ')}</th>)}<th>Action</th></tr></thead><tbody>{filtered.map((r,i)=><tr key={i}>{visibleFields.map(f=><td key={f}>{formatCell(f,r[f])}</td>)}<td><button className="table-btn approve" onClick={()=>edit(r)}>{kind==='users'||kind==='computers'||kind==='maintenance'?'Update':'Edit'}</button>{['departments','labs'].includes(kind)&&<button className="table-btn reject" onClick={()=>remove(r)}>Delete</button>}</td></tr>)}</tbody></table></div>:<EmptyState/>}</div></>;
}

function SchedulePage() {
  const [rows,setRows]=useState([]),[slots,setSlots]=useState([]);
  useEffect(()=>{Promise.all([api('/api/schedules'),api('/api/labs'),api('/api/time-slots')]).then(([scheduleResponse,,slotResponse])=>{setRows(scheduleResponse.data.data);setSlots(slotResponse.data.data);});},[]);
  const add=async()=>{const labId=window.prompt('Laboratory ID','1');const slotId=window.prompt('Time slot ID','1');const date=window.prompt('Date (YYYY-MM-DD)',new Date().toISOString().slice(0,10));if(labId&&slotId&&date)try{await api('/api/schedules',{method:'POST',data:{labId:Number(labId),slotId:Number(slotId),scheduleDate:date, scheduleStatus:'ACTIVE'}});window.location.reload();}catch(e){alert(e.response?.data?.message||'Unable to create schedule');}};
  const edit=async row=>{
    const status=window.prompt('Schedule status: ACTIVE or DISABLED',row.schedule_status);
    if(status)try{await api(`/api/schedules/${row.schedule_id}`,{method:'PUT',data:{labId:row.lab_id,slotId:row.slot_id,scheduleDate:typeof row.schedule_date==='string'?row.schedule_date.slice(0,10):row.schedule_date,scheduleStatus:status}});window.location.reload();}catch(e){alert(e.response?.data?.message||'Unable to update schedule');}
  };
  const addSlot=async()=>{
    const slotName=window.prompt('Time slot name');
    const startTime=window.prompt('Start time (HH:MM)');
    const endTime=window.prompt('End time (HH:MM)');
    if(slotName&&startTime&&endTime)try{
      await api('/api/time-slots',{method:'POST',data:{slotName,startTime,endTime,description:''}});
      window.location.reload();
    }catch(e){alert(e.response?.data?.message||'Unable to create time slot');}
  };
  const editSlot=async slot=>{
    const slotName=window.prompt('Time slot name',slot.slot_name);
    const startTime=window.prompt('Start time (HH:MM)',String(slot.start_time).slice(0,5));
    const endTime=window.prompt('End time (HH:MM)',String(slot.end_time).slice(0,5));
    if(slotName&&startTime&&endTime)try{
      await api(`/api/time-slots/${slot.slot_id}`,{method:'PUT',data:{slotName,startTime,endTime,description:slot.description||''}});
      window.location.reload();
    }catch(e){alert(e.response?.data?.message||'Unable to update time slot');}
  };
  return <><div className="page-heading"><div><h1>Schedule Management</h1><p>Plan laboratory sessions and time slots</p></div><button className="primary-btn" onClick={add}>Create schedule</button></div><div className="panel table-panel"><div className="panel-header"><div><h2>Laboratory schedules</h2><p>Active and disabled sessions</p></div></div>{rows.length?<div className="table-responsive"><table><thead><tr><th>Laboratory</th><th>Date</th><th>Time slot</th><th>Session time</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(r=><tr key={r.schedule_id}><td>{r.lab_name}</td><td>{r.schedule_date}</td><td>{r.slot_name}</td><td>{String(r.start_time).slice(0,5)}–{String(r.end_time).slice(0,5)}</td><td><span className={`status ${r.schedule_status==='ACTIVE'?'approved':'cancelled'}`}>{r.schedule_status}</span></td><td><button className="table-btn approve" onClick={()=>edit(r)}>Edit</button></td></tr>)}</tbody></table></div>:<EmptyState/>}</div><div className="panel table-panel mt-3"><div className="panel-header"><div><h2>Time slots</h2><p>Reusable start and end times</p></div><button className="primary-btn" onClick={addSlot}>Create time slot</button></div>{slots.length?<div className="table-responsive"><table><thead><tr><th>Name</th><th>Start</th><th>End</th><th>Action</th></tr></thead><tbody>{slots.map(slot=><tr key={slot.slot_id}><td>{slot.slot_name}</td><td>{String(slot.start_time).slice(0,5)}</td><td>{String(slot.end_time).slice(0,5)}</td><td><button className="table-btn approve" onClick={()=>editSlot(slot)}>Edit</button></td></tr>)}</tbody></table></div>:<EmptyState/>}</div></>;
}

function Reports() {
  const [data,setData]=useState(null);
  useEffect(()=>{api('/api/reports/dashboard').then(r=>setData(r.data.data));},[]);
  if(!data)return <div className="loading">Loading reports...</div>;
  return <><div className="page-heading"><div><h1>Reports and analytics</h1><p>Real-time booking and resource insights</p></div><a className="primary-btn text-decoration-none" href={`${axios.defaults.baseURL}/api/reports/export`} onClick={e=>{e.preventDefault();api('/api/reports/export',{responseType:'blob'}).then(r=>{const u=URL.createObjectURL(r.data);const a=document.createElement('a');a.href=u;a.download='labslot-bookings.csv';a.click();URL.revokeObjectURL(u);});}}>Export CSV</a></div><div className="chart-grid"><div className="panel"><div className="panel-header"><h2>Laboratory utilization</h2></div><div className="chart"><ResponsiveContainer><BarChart data={data.utilization||[]}><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="value" fill="#12304a"/></BarChart></ResponsiveContainer></div></div><div className="panel"><div className="panel-header"><h2>Department-wise bookings</h2></div><div className="chart"><ResponsiveContainer><BarChart data={data.departmentWise||[]}><XAxis dataKey="name" hide/><YAxis/><Tooltip/><Bar dataKey="value" fill="#159a9c"/></BarChart></ResponsiveContainer></div></div></div></>;
}

function App() {
  const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('labslot_user'))}catch{return null}});
  const [page,setPage]=useState('Dashboard'),[mobile,setMobile]=useState(false);
  useEffect(()=>{if(user)localStorage.setItem('labslot_user',JSON.stringify(user));},[user]);
  useEffect(()=>{if(localStorage.getItem('labslot_token')&&!user)api('/api/auth/profile').then(r=>setUser(r.data.data)).catch(()=>{localStorage.removeItem('labslot_token');});},[user]);
  const logout=()=>{localStorage.removeItem('labslot_token');localStorage.removeItem('labslot_user');setUser(null);};
  if(!user)return <Login onLogin={u=>setUser(u)}/>;
  const menus={
    STUDENT:['Dashboard','Book Laboratory','My Bookings','Booking History','Profile'],
    FACULTY:['Dashboard','Faculty Approvals','All Bookings','Approval History','Laboratory Management','Computer Management','Maintenance','Reports and Analytics','Profile'],
    ADMIN:['Dashboard','Laboratory Management','Computer Management','Schedule Management','Equipment Management','Maintenance','Reports and Analytics','User Management','Department Management','Profile']
  };
  const menuItems=menus[user.role]||menus.STUDENT;
  const render=()=>{
    if(page==='Dashboard')return <Dashboard role={user.role}/>;
    if(page==='Book Laboratory')return <BookLaboratory/>;
    if(page==='My Bookings'||page==='Booking History')return <BookingTable />;
    if(page==='All Bookings')return <BookingTable all />;
    if(page==='Approval History')return <ApprovalHistory/>;
    if(page==='Faculty Approvals')return <BookingTable faculty/>;
    if(page==='Laboratory Management')return <AdminList kind="labs"/>;
    if(page==='Computer Management')return <AdminList kind="computers"/>;
    if(page==='Equipment Management')return <AdminList kind="equipment"/>;
    if(page==='Maintenance')return <AdminList kind="maintenance"/>;
    if(page==='User Management')return <AdminList kind="users"/>;
    if(page==='Department Management')return <AdminList kind="departments"/>;
    if(page==='Schedule Management')return <SchedulePage/>;
    if(page==='Reports and Analytics')return <Reports/>;
    if(page==='Profile')return <><div className="page-heading"><div><h1>Profile</h1><p>Your account information</p></div></div><div className="panel profile-card"><div className="avatar">{user.name?.[0]||'U'}</div><div><h2>{user.name}</h2><p>{user.email}</p><span className="role-badge">{user.role}</span>{user.USN&&<p className="mt-3">USN: <strong>{user.USN}</strong></p>}</div></div></>;
    return <Dashboard role={user.role}/>;
  };
  return <div className="app-shell"><aside className={mobile?'sidebar open':'sidebar'}><div className="brand"><div className="brand-mark sm"><FlaskConical size={20}/></div><div><strong>LabSlot</strong><span>College Lab Portal</span></div></div><nav>{menuItems.map(item=>{const Icon=icons[item]||LayoutDashboard;return <button key={item} className={page===item?'active':''} onClick={()=>{setPage(item);setMobile(false)}}><Icon size={18}/><span>{item}</span></button>})}</nav><button className="logout" onClick={logout}><LogOut size={18}/><span>Logout</span></button></aside>{mobile&&<div className="scrim" onClick={()=>setMobile(false)}/>}<main><header className="topbar"><button className="menu-btn" onClick={()=>setMobile(!mobile)}><Menu size={22}/></button><div className="search-box"><Search size={17}/><span>Search</span></div><div className="top-actions"><button className="icon-btn"><Bell size={18}/></button><button className="user-chip" onClick={()=>setPage('Profile')}><div className="avatar sm-avatar">{user.name?.[0]||'U'}</div><div><strong>{user.name}</strong><span>{user.role}</span></div></button></div></header><section className="content">{render()}</section></main></div>;
}

export default App;
