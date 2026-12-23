import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { pool } from './db.js';

dotenv.config();

const app = express();
app.use(cors({
  origin: process.env.CORS_ORIGIN ||
    (process.env.VERCEL ? true : 'http://localhost:5173')
}));
app.use(express.json({ limit: '1mb' }));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDist = path.resolve(__dirname, '../../frontend/dist');

const success = (res, data, status = 200) => res.status(status).json({ success: true, data });
const failure = (res, message, status = 400, details) =>
  res.status(status).json({ success: false, message, ...(details ? { details } : {}) });
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return failure(res, 'Validation failed', 422, errors.array());
  next();
};

const signToken = user => jwt.sign(
  { userId: user.user_id, role: user.role, email: user.email },
  process.env.JWT_SECRET || 'development-secret-change-me',
  { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
);

const auth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return failure(res, 'Authentication required', 401);
  try {
    req.user = jwt.verify(header.slice(7), process.env.JWT_SECRET || 'development-secret-change-me');
    next();
  } catch {
    return failure(res, 'Invalid or expired token', 401);
  }
};

const roles = (...allowed) => (req, res, next) =>
  allowed.includes(req.user.role) ? next() : failure(res, 'Insufficient permissions', 403);

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    success(res, { status: 'healthy', database: 'connected' });
  } catch (error) {
    failure(res, 'Database unavailable', 503, error.code);
  }
});

app.post('/api/auth/register',
  body('name').trim().isLength({ min: 2 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('usn').trim().isLength({ min: 3 }),
  body('departmentId').isInt({ min: 1 }),
  validate,
  async (req, res, next) => {
    try {
      const { name, email, password, usn, departmentId, phone } = req.body;
      const [existing] = await pool.query(
        'SELECT user_id FROM `User` WHERE LOWER(email) = LOWER(?) OR USN = ?', [email, usn]
      );
      if (existing.length) return failure(res, 'Email or USN already registered', 409);
      const passwordHash = await bcrypt.hash(password, 12);
      const [result] = await pool.query(
        'INSERT INTO `User` (name,email,password_hash,role,USN,department_id,phone,account_status) VALUES (?,?,?,\'STUDENT\',?,?,?,\'ACTIVE\')',
        [name, email, passwordHash, usn, departmentId, phone || null]
      );
      const user = { user_id: result.insertId, name, email, role: 'STUDENT', USN: usn };
      success(res, { token: signToken(user), user }, 201);
    } catch (error) { next(error); }
  });

app.post('/api/auth/login',
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  validate,
  async (req, res, next) => {
    try {
      const [rows] = await pool.query('SELECT * FROM `User` WHERE LOWER(email) = LOWER(?)', [req.body.email]);
      if (!rows.length) return failure(res, 'Invalid email or password', 401);
      const user = rows[0];
      if (user.account_status !== 'ACTIVE') return failure(res, 'Account is inactive', 403);
      if (!(await bcrypt.compare(req.body.password, user.password_hash))) {
        return failure(res, 'Invalid email or password', 401);
      }
      success(res, { token: signToken(user), user: publicUser(user) });
    } catch (error) { next(error); }
  });

function publicUser(u) {
  return { user_id: u.user_id, name: u.name, email: u.email, role: u.role, USN: u.USN,
    staff_code: u.staff_code, department_id: u.department_id, department_name: u.department_name || null,
    phone: u.phone, account_status: u.account_status };
}

app.get('/api/auth/profile', auth, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT u.*, d.department_name FROM `User` u LEFT JOIN Department d ON d.department_id=u.department_id WHERE u.user_id=?',
      [req.user.userId]
    );
    if (!rows.length) return failure(res, 'User not found', 404);
    success(res, publicUser(rows[0]));
  } catch (error) { next(error); }
});

// Departments
app.get('/api/departments', auth, async (_req, res, next) => {
  try { const [rows] = await pool.query('SELECT * FROM Department ORDER BY department_name'); success(res, rows); }
  catch (error) { next(error); }
});
app.post('/api/departments', auth, roles('ADMIN'),
  body('departmentName').trim().notEmpty(), body('departmentCode').trim().notEmpty(), validate,
  async (req, res, next) => {
    try {
      const [r] = await pool.query('INSERT INTO Department (department_name,department_code,description) VALUES (?,?,?)',
        [req.body.departmentName, req.body.departmentCode, req.body.description || null]);
      success(res, { department_id: r.insertId }, 201);
    } catch (error) { next(error); }
  });
app.put('/api/departments/:id', auth, roles('ADMIN'), async (req, res, next) => {
  try {
    await pool.query('UPDATE Department SET department_name=?,department_code=?,description=? WHERE department_id=?',
      [req.body.departmentName, req.body.departmentCode, req.body.description || null, req.params.id]);
    success(res, { updated: true });
  } catch (error) { next(error); }
});
app.delete('/api/departments/:id', auth, roles('ADMIN'), async (req, res, next) => {
  try { await pool.query('DELETE FROM Department WHERE department_id=?', [req.params.id]); success(res, { deleted: true }); }
  catch (error) { next(error); }
});

// Users
app.get('/api/users', auth, roles('ADMIN'), async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT u.*,d.department_name FROM `User` u LEFT JOIN Department d ON d.department_id=u.department_id ORDER BY u.created_at DESC');
    success(res, rows.map(publicUser));
  } catch (error) { next(error); }
});
app.get('/api/users/:id', auth, async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT u.*,d.department_name FROM `User` u LEFT JOIN Department d ON d.department_id=u.department_id WHERE u.user_id=?',[req.params.id]);
    if (!rows.length) return failure(res, 'User not found', 404);
    success(res, publicUser(rows[0]));
  } catch (error) { next(error); }
});
app.post('/api/users/faculty', auth, roles('ADMIN'),
  body('name').trim().notEmpty(), body('email').isEmail(), body('password').isLength({min:8}),
  body('staffCode').trim().notEmpty(), body('departmentId').isInt(), validate,
  async (req, res, next) => {
    try {
      const hash = await bcrypt.hash(req.body.password,12);
      const [r] = await pool.query(
        'INSERT INTO `User` (name,email,password_hash,role,staff_code,department_id,phone,account_status) VALUES (?,?,?,\'FACULTY\',?,?,?,\'ACTIVE\')',
        [req.body.name,req.body.email,hash,req.body.staffCode,req.body.departmentId,req.body.phone || null]);
      success(res,{user_id:r.insertId},201);
    } catch (error) { next(error); }
  });
app.put('/api/users/:id', auth, roles('ADMIN'), async (req,res,next)=>{
  try {
    await pool.query('UPDATE `User` SET name=?,email=?,phone=?,department_id=? WHERE user_id=?',
      [req.body.name,req.body.email,req.body.phone||null,req.body.departmentId||null,req.params.id]);
    success(res,{updated:true});
  } catch(error){next(error);}
});
app.patch('/api/users/:id/status', auth, roles('ADMIN'), async (req,res,next)=>{
  try {
    await pool.query('UPDATE `User` SET account_status=? WHERE user_id=?',[req.body.accountStatus,req.params.id]);
    success(res,{updated:true});
  } catch(error){next(error);}
});

// Laboratories and computers
app.get('/api/labs', auth, async (req,res,next)=>{
  try { const [rows]=await pool.query('SELECT l.*,d.department_name FROM Laboratory l JOIN Department d ON d.department_id=l.department_id ORDER BY l.lab_name',[ ]); success(res,rows); }
  catch(error){next(error);}
});
app.get('/api/labs/:id', auth, async (req,res,next)=>{
  try { const [rows]=await pool.query('SELECT l.*,d.department_name FROM Laboratory l JOIN Department d ON d.department_id=l.department_id WHERE l.lab_id=?',[req.params.id]); if(!rows.length)return failure(res,'Lab not found',404);success(res,rows[0]);}
  catch(error){next(error);}
});
app.post('/api/labs',auth,roles('ADMIN'),async(req,res,next)=>{
  try{const [r]=await pool.query('INSERT INTO Laboratory (lab_name,lab_code,location,capacity,description,department_id,status) VALUES (?,?,?,?,?,?,?)',
    [req.body.labName,req.body.labCode,req.body.location,req.body.capacity,req.body.description||null,req.body.departmentId,req.body.status||'ACTIVE']);success(res,{lab_id:r.insertId},201);}
  catch(error){next(error);}
});
app.put('/api/labs/:id',auth,roles('ADMIN'),async(req,res,next)=>{
  try{await pool.query('UPDATE Laboratory SET lab_name=?,lab_code=?,location=?,capacity=?,description=?,department_id=?,status=? WHERE lab_id=?',
    [req.body.labName,req.body.labCode,req.body.location,req.body.capacity,req.body.description||null,req.body.departmentId,req.body.status,req.params.id]);success(res,{updated:true});}
  catch(error){next(error);}
});
app.delete('/api/labs/:id',auth,roles('ADMIN'),async(req,res,next)=>{
  try{await pool.query('DELETE FROM Laboratory WHERE lab_id=?',[req.params.id]);success(res,{deleted:true});}catch(error){next(error);}
});
app.get('/api/computers',auth,async(req,res,next)=>{
  try{const [rows]=await pool.query('SELECT c.*,l.lab_name FROM Computer c JOIN Laboratory l ON l.lab_id=c.lab_id ORDER BY c.computer_number');success(res,rows);}catch(error){next(error);}
});
app.post('/api/computers',auth,roles('ADMIN'),async(req,res,next)=>{
  try{const [r]=await pool.query('INSERT INTO Computer (lab_id,asset_tag,computer_number,specifications,operating_system,status) VALUES (?,?,?,?,?,?)',
    [req.body.labId,req.body.assetTag,req.body.computerNumber,req.body.specifications||null,req.body.operatingSystem||null,req.body.status||'AVAILABLE']);success(res,{computer_id:r.insertId},201);}catch(error){next(error);}
});
app.put('/api/computers/:id',auth,roles('ADMIN'),async(req,res,next)=>{
  try{await pool.query('UPDATE Computer SET lab_id=?,asset_tag=?,computer_number=?,specifications=?,operating_system=?,status=? WHERE computer_id=?',
    [req.body.labId,req.body.assetTag,req.body.computerNumber,req.body.specifications||null,req.body.operatingSystem||null,req.body.status,req.params.id]);success(res,{updated:true});}catch(error){next(error);}
});
app.patch('/api/computers/:id/status',auth,roles('ADMIN'),async(req,res,next)=>{
  try{await pool.query('UPDATE Computer SET status=? WHERE computer_id=?',[req.body.status,req.params.id]);success(res,{updated:true});}catch(error){next(error);}
});

// Time slots and schedules
app.get('/api/time-slots',auth,async(_req,res,next)=>{
  try{const [rows]=await pool.query('SELECT * FROM Time_Slot ORDER BY start_time');success(res,rows);}catch(error){next(error);}
});
app.post('/api/time-slots',auth,roles('ADMIN'),async(req,res,next)=>{
  try{const [r]=await pool.query('INSERT INTO Time_Slot(slot_name,start_time,end_time,description) VALUES (?,?,?,?)',[req.body.slotName,req.body.startTime,req.body.endTime,req.body.description||null]);success(res,{slot_id:r.insertId},201);}catch(error){next(error);}
});
app.put('/api/time-slots/:id',auth,roles('ADMIN'),async(req,res,next)=>{
  try{await pool.query('UPDATE Time_Slot SET slot_name=?,start_time=?,end_time=?,description=? WHERE slot_id=?',[req.body.slotName,req.body.startTime,req.body.endTime,req.body.description||null,req.params.id]);success(res,{updated:true});}catch(error){next(error);}
});
app.get('/api/schedules',auth,async(req,res,next)=>{
  try{const [rows]=await pool.query(`SELECT s.*,l.lab_name,l.status lab_status,t.slot_name,t.start_time,t.end_time
    FROM Lab_Schedule s JOIN Laboratory l ON l.lab_id=s.lab_id JOIN Time_Slot t ON t.slot_id=s.slot_id
    WHERE (?='' OR s.schedule_date=? OR 1=1) ORDER BY s.schedule_date,t.start_time`,[req.query.date||'']);success(res,rows);}catch(error){next(error);}
});
app.get('/api/labs/:id/schedules',auth,async(req,res,next)=>{
  try{const [rows]=await pool.query(`SELECT s.*,l.lab_name,l.capacity,l.status lab_status,t.slot_name,t.start_time,t.end_time
    FROM Lab_Schedule s JOIN Laboratory l ON l.lab_id=s.lab_id JOIN Time_Slot t ON t.slot_id=s.slot_id
    WHERE s.lab_id=? AND (?='' OR s.schedule_date>=?) ORDER BY s.schedule_date,t.start_time`,
    [req.params.id,req.query.date||'',req.query.date||'']);success(res,rows);}catch(error){next(error);}
});
app.post('/api/schedules',auth,roles('ADMIN'),async(req,res,next)=>{
  try{const [r]=await pool.query('INSERT INTO Lab_Schedule(lab_id,slot_id,schedule_date,schedule_status) VALUES (?,?,?,?)',
    [req.body.labId,req.body.slotId,req.body.scheduleDate,req.body.scheduleStatus||'ACTIVE']);success(res,{schedule_id:r.insertId},201);}catch(error){next(error);}
});
app.put('/api/schedules/:id',auth,roles('ADMIN'),async(req,res,next)=>{
  try{await pool.query('UPDATE Lab_Schedule SET lab_id=?,slot_id=?,schedule_date=?,schedule_status=? WHERE schedule_id=?',
    [req.body.labId,req.body.slotId,req.body.scheduleDate,req.body.scheduleStatus,req.params.id]);success(res,{updated:true});}catch(error){next(error);}
});

// Booking purposes
app.get('/api/booking-purposes',auth,async(_req,res,next)=>{
  try{const [rows]=await pool.query('SELECT * FROM Booking_Purpose ORDER BY purpose_name');success(res,rows);}catch(error){next(error);}
});

// Booking creation and management
app.post('/api/bookings',auth,roles('STUDENT'),async(req,res,next)=>{
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const [users]=await conn.query('SELECT account_status FROM `User` WHERE user_id=? FOR UPDATE',[req.user.userId]);
    if(!users.length||users[0].account_status!=='ACTIVE')throw Object.assign(new Error('Deactivated accounts cannot make bookings'),{statusCode:403});
    const [schedules]=await conn.query(`SELECT s.*,l.capacity,l.status lab_status,t.start_time,t.end_time
      FROM Lab_Schedule s JOIN Laboratory l ON l.lab_id=s.lab_id JOIN Time_Slot t ON t.slot_id=s.slot_id
      WHERE s.schedule_id=? FOR UPDATE`,[req.body.scheduleId]);
    if(!schedules.length)throw Object.assign(new Error('Schedule not found'),{statusCode:404});
    const s=schedules[0];
    if(s.lab_status!=='ACTIVE'||s.schedule_status!=='ACTIVE')throw Object.assign(new Error('Inactive laboratory or disabled schedule'),{statusCode:409});
    const scheduleDate = typeof s.schedule_date === 'string'
      ? s.schedule_date.slice(0,10)
      : s.schedule_date.toISOString().slice(0,10);
    if(new Date(`${scheduleDate}T${s.start_time}`)<=new Date())throw Object.assign(new Error('Cannot book a past session'),{statusCode:409});
    const [dupes]=await conn.query(`SELECT booking_id FROM Booking WHERE user_id=? AND schedule_id=? AND booking_status IN ('PENDING','APPROVED') LIMIT 1`,
      [req.user.userId,req.body.scheduleId]);
    if(dupes.length)throw Object.assign(new Error('Duplicate active booking for this session'),{statusCode:409});
    const [counts]=await conn.query(`SELECT COUNT(*) count FROM Booking WHERE schedule_id=? AND booking_status IN ('PENDING','APPROVED')`,
      [req.body.scheduleId]);
    if(counts[0].count>=s.capacity)throw Object.assign(new Error('Laboratory capacity has been reached'),{statusCode:409});
    const [r]=await conn.query('INSERT INTO Booking(user_id,schedule_id,purpose_id,booking_status) VALUES (?,?,?,\'PENDING\')',
      [req.user.userId,req.body.scheduleId,req.body.purposeId]);
    await conn.commit();
    success(res,{booking_id:r.insertId,booking_status:'PENDING'},201);
  }catch(error){
    await conn.rollback();
    if(error.statusCode)return failure(res,error.message,error.statusCode);
    next(error);
  }finally{conn.release();}
});
app.get('/api/bookings/my',auth,roles('STUDENT'),async(req,res,next)=>{
  try{const [rows]=await pool.query(`SELECT b.*,p.purpose_name,l.lab_name,l.location,t.slot_name,t.start_time,t.end_time,s.schedule_date
    FROM Booking b JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id JOIN Laboratory l ON l.lab_id=s.lab_id
    JOIN Time_Slot t ON t.slot_id=s.slot_id JOIN Booking_Purpose p ON p.purpose_id=b.purpose_id
    WHERE b.user_id=? ORDER BY b.booked_at DESC`,[req.user.userId]);success(res,rows);}catch(error){next(error);}
});
app.get('/api/bookings/:id',auth,async(req,res,next)=>{
  try{const [rows]=await pool.query(`SELECT b.*,u.name,u.USN,p.purpose_name,l.lab_name,t.slot_name,t.start_time,t.end_time,s.schedule_date
    FROM Booking b JOIN \`User\` u ON u.user_id=b.user_id JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id JOIN Laboratory l ON l.lab_id=s.lab_id
    JOIN Time_Slot t ON t.slot_id=s.slot_id JOIN Booking_Purpose p ON p.purpose_id=b.purpose_id WHERE b.booking_id=?`,
    [req.params.id]);if(!rows.length)return failure(res,'Booking not found',404);success(res,rows[0]);}catch(error){next(error);}
});
app.get('/api/bookings',auth,roles('FACULTY','ADMIN'),async(_req,res,next)=>{
  try{const [rows]=await pool.query(`SELECT b.*,u.name,u.USN,p.purpose_name,l.lab_name,t.slot_name,t.start_time,t.end_time,s.schedule_date
    FROM Booking b JOIN \`User\` u ON u.user_id=b.user_id JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id JOIN Laboratory l ON l.lab_id=s.lab_id
    JOIN Time_Slot t ON t.slot_id=s.slot_id JOIN Booking_Purpose p ON p.purpose_id=b.purpose_id ORDER BY b.booked_at DESC`);
    success(res,rows);}catch(error){next(error);}
});
app.patch('/api/bookings/:id/cancel',auth,roles('STUDENT'),async(req,res,next)=>{
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const [rows]=await conn.query(`SELECT b.booking_status,s.schedule_date,t.start_time FROM Booking b JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id JOIN Time_Slot t ON t.slot_id=s.slot_id WHERE b.booking_id=? AND b.user_id=? FOR UPDATE`,
      [req.params.id,req.user.userId]);
    if(!rows.length)throw Object.assign(new Error('Booking not found'),{statusCode:404});
    if(!['PENDING','APPROVED'].includes(rows[0].booking_status))throw Object.assign(new Error('Only pending or approved bookings can be cancelled'),{statusCode:409});
    const cancelDate = typeof rows[0].schedule_date === 'string'
      ? rows[0].schedule_date.slice(0,10)
      : rows[0].schedule_date.toISOString().slice(0,10);
    if(new Date(`${cancelDate}T${rows[0].start_time}`)<=new Date())throw Object.assign(new Error('Cannot cancel after the session starts'),{statusCode:409});
    await conn.query('UPDATE Booking SET booking_status=\'CANCELLED\',cancellation_reason=? WHERE booking_id=?',[req.body.reason||'Cancelled by student',req.params.id]);
    await conn.commit();success(res,{cancelled:true});
  }catch(error){await conn.rollback();if(error.statusCode)return failure(res,error.message,error.statusCode);next(error);}finally{conn.release();}
});

// Approvals
app.get('/api/approvals/pending',auth,roles('FACULTY','ADMIN'),async(_req,res,next)=>{
  try{const [rows]=await pool.query(`SELECT b.*,u.name,u.USN,d.department_name,p.purpose_name,l.lab_name,t.slot_name,t.start_time,t.end_time,s.schedule_date
    FROM Booking b JOIN \`User\` u ON u.user_id=b.user_id LEFT JOIN Department d ON d.department_id=u.department_id
    JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id JOIN Laboratory l ON l.lab_id=s.lab_id JOIN Time_Slot t ON t.slot_id=s.slot_id
    JOIN Booking_Purpose p ON p.purpose_id=b.purpose_id WHERE b.booking_status='PENDING' ORDER BY b.booked_at`);
    success(res,rows);}catch(error){next(error);}
});
app.get('/api/approvals/history',auth,roles('FACULTY','ADMIN'),async(_req,res,next)=>{
  try{const [rows]=await pool.query(`SELECT ba.*,b.booking_status,u.name student_name,fac.name faculty_name
    FROM Booking_Approval ba JOIN Booking b ON b.booking_id=ba.booking_id JOIN \`User\` u ON u.user_id=b.user_id
    JOIN \`User\` fac ON fac.user_id=ba.faculty_id ORDER BY ba.reviewed_at DESC`);
    success(res,rows);}catch(error){next(error);}
});
app.patch('/api/approvals/:id',auth,roles('FACULTY'),async(req,res,next)=>{
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const [bookings]=await conn.query('SELECT booking_status,user_id FROM Booking WHERE booking_id=? FOR UPDATE',[req.params.id]);
    if(!bookings.length)throw Object.assign(new Error('Booking not found'),{statusCode:404});
    if(bookings[0].booking_status!=='PENDING')throw Object.assign(new Error('Booking has already been reviewed'),{statusCode:409});
    const [existing]=await conn.query('SELECT approval_id FROM Booking_Approval WHERE booking_id=?',[req.params.id]);
    if(existing.length)throw Object.assign(new Error('Faculty cannot approve twice'),{statusCode:409});
    const decision=req.body.decision;
    if(!['APPROVED','REJECTED'].includes(decision))throw Object.assign(new Error('Decision must be APPROVED or REJECTED'),{statusCode:422});
    await conn.query('INSERT INTO Booking_Approval(booking_id,faculty_id,decision,remarks) VALUES (?,?,?,?)',
      [req.params.id,req.user.userId,decision,req.body.remarks||null]);
    await conn.query('UPDATE Booking SET booking_status=? WHERE booking_id=?',[decision,req.params.id]);
    await conn.commit();success(res,{decision});
  }catch(error){await conn.rollback();if(error.statusCode)return failure(res,error.message,error.statusCode);next(error);}finally{conn.release();}
});

// Equipment and maintenance
app.get('/api/equipment',auth,async(_req,res,next)=>{try{const [rows]=await pool.query('SELECT * FROM Equipment ORDER BY equipment_name');success(res,rows);}catch(error){next(error);}});
app.post('/api/equipment',auth,roles('ADMIN'),async(req,res,next)=>{try{const [r]=await pool.query('INSERT INTO Equipment(equipment_name,category,description) VALUES (?,?,?)',[req.body.equipmentName,req.body.category,req.body.description||null]);success(res,{equipment_id:r.insertId},201);}catch(error){next(error);}});
app.put('/api/equipment/:id',auth,roles('ADMIN'),async(req,res,next)=>{try{await pool.query('UPDATE Equipment SET equipment_name=?,category=?,description=? WHERE equipment_id=?',[req.body.equipmentName,req.body.category,req.body.description||null,req.params.id]);success(res,{updated:true});}catch(error){next(error);}});
app.get('/api/labs/:id/equipment',auth,async(req,res,next)=>{try{const [rows]=await pool.query(`SELECT le.*,e.equipment_name,e.category FROM Lab_Equipment le JOIN Equipment e ON e.equipment_id=le.equipment_id WHERE le.lab_id=?`,[req.params.id]);success(res,rows);}catch(error){next(error);}});
app.post('/api/lab-equipment',auth,roles('ADMIN'),async(req,res,next)=>{try{const [r]=await pool.query('INSERT INTO Lab_Equipment(lab_id,equipment_id,quantity,equipment_condition) VALUES (?,?,?,?)',[req.body.labId,req.body.equipmentId,req.body.quantity,req.body.condition||'GOOD']);success(res,{lab_equipment_id:r.insertId},201);}catch(error){next(error);}});
app.put('/api/lab-equipment/:id',auth,roles('ADMIN'),async(req,res,next)=>{try{await pool.query('UPDATE Lab_Equipment SET quantity=?,equipment_condition=? WHERE lab_equipment_id=?',[req.body.quantity,req.body.condition,req.params.id]);success(res,{updated:true});}catch(error){next(error);}});

app.get('/api/maintenance',auth,async(_req,res,next)=>{try{const [rows]=await pool.query(`SELECT m.*,c.asset_tag,c.computer_number,l.lab_name,u.name reporter FROM Maintenance m JOIN Computer c ON c.computer_id=m.computer_id JOIN Laboratory l ON l.lab_id=c.lab_id JOIN \`User\` u ON u.user_id=m.reported_by ORDER BY m.reported_date DESC`);success(res,rows);}catch(error){next(error);}});
app.post('/api/maintenance',auth,async(req,res,next)=>{try{const [r]=await pool.query('INSERT INTO Maintenance(computer_id,reported_by,issue_description,reported_date,maintenance_status,remarks) VALUES (?,?,?,CURDATE(),?,?)',[req.body.computerId,req.user.userId,req.body.issueDescription,req.body.status||'REPORTED',req.body.remarks||null]);success(res,{maintenance_id:r.insertId},201);}catch(error){next(error);}});
app.put('/api/maintenance/:id',auth,roles('ADMIN','FACULTY'),async(req,res,next)=>{try{await pool.query('UPDATE Maintenance SET maintenance_status=?,resolved_date=?,remarks=? WHERE maintenance_id=?',[req.body.status,req.body.status==='RESOLVED'?req.body.resolvedDate||new Date().toISOString().slice(0,10):null,req.body.remarks||null,req.params.id]);success(res,{updated:true});}catch(error){next(error);}});

// Reports
app.get('/api/reports/dashboard',auth,async(req,res,next)=>{
  try{
    if(req.user.role==='STUDENT'){
      const [totalBookings]=await pool.query('SELECT COUNT(*) value FROM Booking WHERE user_id=?',[req.user.userId]);
      const [pending]=await pool.query(`SELECT COUNT(*) value FROM Booking WHERE user_id=? AND booking_status='PENDING'`,[req.user.userId]);
      const [approved]=await pool.query(`SELECT COUNT(*) value FROM Booking WHERE user_id=? AND booking_status='APPROVED'`,[req.user.userId]);
      const [rejected]=await pool.query(`SELECT COUNT(*) value FROM Booking WHERE user_id=? AND booking_status='REJECTED'`,[req.user.userId]);
      const [status]=await pool.query(`SELECT booking_status name,COUNT(*) value FROM Booking WHERE user_id=? GROUP BY booking_status`,[req.user.userId]);
      const [recent]=await pool.query(`SELECT b.booking_id,b.booking_status,b.booked_at,l.lab_name,t.slot_name,s.schedule_date
        FROM Booking b JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id JOIN Laboratory l ON l.lab_id=s.lab_id JOIN Time_Slot t ON t.slot_id=s.slot_id
        WHERE b.user_id=? ORDER BY b.booked_at DESC LIMIT 5`,[req.user.userId]);
      return success(res,{totalBookings:totalBookings[0].value,pending:pending[0].value,approved:approved[0].value,rejected:rejected[0].value,status,monthly:[],departmentWise:[],utilization:[],recent});
    }
    if(req.user.role==='FACULTY'){
      const [total]=await pool.query('SELECT COUNT(*) value FROM Booking');
      const [pending]=await pool.query(`SELECT COUNT(*) value FROM Booking WHERE booking_status='PENDING'`);
      const [approved]=await pool.query(`SELECT COUNT(*) value FROM Booking WHERE booking_status='APPROVED'`);
      const [rejected]=await pool.query(`SELECT COUNT(*) value FROM Booking WHERE booking_status='REJECTED'`);
      const [status]=await pool.query(`SELECT booking_status name,COUNT(*) value FROM Booking GROUP BY booking_status`);
      const [recent]=await pool.query(`SELECT b.booking_id,b.booking_status,b.booked_at,u.name student_name,l.lab_name
        FROM Booking b JOIN \`User\` u ON u.user_id=b.user_id JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id JOIN Laboratory l ON l.lab_id=s.lab_id
        ORDER BY b.booked_at DESC LIMIT 5`);
      return success(res,{totalBookings:total[0].value,pending:pending[0].value,approved:approved[0].value,rejected:rejected[0].value,status,monthly:[],departmentWise:[],utilization:[],recent});
    }
    const [[users],[labs],[computers],[bookings],[pending],[approved],[rejected]]=await Promise.all([
      pool.query('SELECT COUNT(*) value FROM `User`'),pool.query('SELECT COUNT(*) value FROM Laboratory'),
      pool.query('SELECT COUNT(*) value FROM Computer'),pool.query('SELECT COUNT(*) value FROM Booking'),
      pool.query(`SELECT COUNT(*) value FROM Booking WHERE booking_status='PENDING'`),
      pool.query(`SELECT COUNT(*) value FROM Booking WHERE booking_status='APPROVED'`),
      pool.query(`SELECT COUNT(*) value FROM Booking WHERE booking_status='REJECTED'`)
    ]);
    const [departmentWise]=await pool.query(`SELECT d.department_name name,COUNT(b.booking_id) value FROM Department d LEFT JOIN Laboratory l ON l.department_id=d.department_id LEFT JOIN Lab_Schedule s ON s.lab_id=l.lab_id LEFT JOIN Booking b ON b.schedule_id=s.schedule_id GROUP BY d.department_id,d.department_name ORDER BY value DESC`);
    const [status]=await pool.query(`SELECT booking_status name,COUNT(*) value FROM Booking GROUP BY booking_status`);
    const [monthly]=await pool.query(`SELECT DATE_FORMAT(booked_at,'%b') name,COUNT(*) value FROM Booking WHERE booked_at>=DATE_SUB(CURDATE(),INTERVAL 6 MONTH) GROUP BY DATE_FORMAT(booked_at,'%Y-%m'),DATE_FORMAT(booked_at,'%b') ORDER BY DATE_FORMAT(booked_at,'%Y-%m')`);
    const [utilization]=await pool.query(`SELECT l.lab_name name,COUNT(b.booking_id) value FROM Laboratory l LEFT JOIN Lab_Schedule s ON s.lab_id=l.lab_id LEFT JOIN Booking b ON b.schedule_id=s.schedule_id AND b.booking_status IN ('PENDING','APPROVED') GROUP BY l.lab_id,l.lab_name ORDER BY value DESC`);
    success(res,{totalUsers:users[0].value,totalLabs:labs[0].value,totalComputers:computers[0].value,totalBookings:bookings[0].value,pending:pending[0].value,approved:approved[0].value,rejected:rejected[0].value,departmentWise,status,monthly,utilization});
  }catch(error){next(error);}
});
app.get('/api/reports/bookings',auth,roles('ADMIN','FACULTY'),async(_req,res,next)=>{try{const [rows]=await pool.query(`SELECT DATE(booked_at) report_date,booking_status,COUNT(*) total FROM Booking GROUP BY DATE(booked_at),booking_status ORDER BY report_date DESC`);success(res,rows);}catch(error){next(error);}});
app.get('/api/reports/lab-utilization',auth,roles('ADMIN','FACULTY'),async(_req,res,next)=>{try{const [rows]=await pool.query(`SELECT l.lab_name,COUNT(CASE WHEN b.booking_status IN ('PENDING','APPROVED') THEN 1 END) active_bookings,COUNT(b.booking_id) total_bookings FROM Laboratory l LEFT JOIN Lab_Schedule s ON s.lab_id=l.lab_id LEFT JOIN Booking b ON b.schedule_id=s.schedule_id GROUP BY l.lab_id,l.lab_name`);success(res,rows);}catch(error){next(error);}});
app.get('/api/reports/department-wise',auth,roles('ADMIN','FACULTY'),async(_req,res,next)=>{try{const [rows]=await pool.query(`SELECT d.department_name,COUNT(b.booking_id) total_bookings FROM Department d LEFT JOIN Laboratory l ON l.department_id=d.department_id LEFT JOIN Lab_Schedule s ON s.lab_id=l.lab_id LEFT JOIN Booking b ON b.schedule_id=s.schedule_id GROUP BY d.department_id,d.department_name`);success(res,rows);}catch(error){next(error);}});
app.get('/api/reports/maintenance',auth,roles('ADMIN','FACULTY'),async(_req,res,next)=>{try{const [rows]=await pool.query(`SELECT maintenance_status,COUNT(*) total FROM Maintenance GROUP BY maintenance_status`);success(res,rows);}catch(error){next(error);}});
app.get('/api/reports/export',auth,roles('ADMIN','FACULTY'),async(_req,res,next)=>{
  try{const [rows]=await pool.query(`SELECT b.booking_id,u.name student_name,u.USN,l.lab_name,
    DATE_FORMAT(s.schedule_date,'%Y-%m-%d') schedule_date,t.slot_name,b.booking_status,
    DATE_FORMAT(b.booked_at,'%Y-%m-%d %H:%i:%s') booked_at
    FROM Booking b JOIN \`User\` u ON u.user_id=b.user_id JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id JOIN Laboratory l ON l.lab_id=s.lab_id JOIN Time_Slot t ON t.slot_id=s.slot_id`);
    const headers=['booking_id','student_name','USN','lab_name','schedule_date','slot_name','booking_status','booked_at'];
    const csv=[headers.join(','),...rows.map(r=>headers.map(h=>`"${String(r[h]??'').replaceAll('"','""')}"`).join(','))].join('\n');
    res.setHeader('Content-Type','text/csv');res.setHeader('Content-Disposition','attachment; filename="labslot-bookings.csv"');res.send(csv);
  }catch(error){next(error);}
});

app.use(express.static(frontendDist));
app.get('/{*splat}', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(frontendDist, 'index.html'), error => {
    if (error) next(error);
  });
});

app.use((req,res)=>failure(res,'Endpoint not found',404));
app.use((error,_req,res,_next)=>{
  console.error(error);
  const databaseMessages = {
    ER_DUP_ENTRY: [error.sqlMessage || 'Duplicate value conflicts with an existing record', 409],
    ER_NO_REFERENCED_ROW_2: ['Referenced record does not exist', 409],
    ER_ROW_IS_REFERENCED_2: ['Record is still referenced and cannot be deleted', 409],
    ER_CHECK_CONSTRAINT_VIOLATED: ['A database check constraint was violated', 422],
    ER_BAD_NULL_ERROR: ['A required database value is missing', 422],
    ER_DATA_TOO_LONG: ['A provided value is too long', 422],
    ER_SIGNAL_EXCEPTION: [error.sqlMessage || 'Database constraint conflict', 409]
  };
  const [message, status] = databaseMessages[error.code] ||
    (error.code?.startsWith('ER_') ? ['Database constraint conflict', 409] : ['Internal server error', 500]);
  failure(res, message, status);
});

export default app;

if (!process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`LabSlot API listening on http://localhost:${port}`));
}
