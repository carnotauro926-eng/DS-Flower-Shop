const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const db = new sqlite3.Database(path.join(__dirname, 'flower_shop.db'));
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({limit:'2mb'}));
app.use(express.urlencoded({extended:true}));
app.use(session({
  secret: process.env.SESSION_SECRET || 'CAMBIA-ESTE-SECRETO-ANTES-DE-PUBLICAR',
  resave: false, saveUninitialized: false,
  cookie: { httpOnly:true, sameSite:'lax', secure:false, maxAge: 1000*60*60*8 }
}));
app.use(express.static(path.join(__dirname,'public')));

db.serialize(()=>{
 db.run(`CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'customer', created_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
 db.run(`CREATE TABLE IF NOT EXISTS products(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category TEXT NOT NULL,
  price REAL NOT NULL, description TEXT, image TEXT, stock INTEGER DEFAULT 10,
  active INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
 db.run(`CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, total REAL NOT NULL,
  status TEXT DEFAULT 'Pendiente', payment_method TEXT NOT NULL, delivery TEXT NOT NULL,
  notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id))`);
 db.run(`CREATE TABLE IF NOT EXISTS order_items(
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL, product_id INTEGER NOT NULL,
  name TEXT NOT NULL, price REAL NOT NULL, quantity INTEGER NOT NULL,
  FOREIGN KEY(order_id) REFERENCES orders(id))`);
 db.get('SELECT id FROM users WHERE email=?',['admin@dsflower.local'],(e,row)=>{
   if(!row) bcrypt.hash('Admin1234!',10,(err,hash)=>{
     if(!err) db.run('INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?)',
       ['Administrador','admin@dsflower.local',hash,'admin']);
   });
 });
 db.get('SELECT COUNT(*) n FROM products',(e,row)=>{
   if(row && row.n===0){
     const samples=[
      ['Ramo Clásico de Rosas','rosas',650,'Rosas rojas seleccionadas para una ocasión especial.','https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=900&q=80',12],
      ['Arreglo Primavera','mixtos',520,'Una mezcla alegre de flores de temporada.','https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&q=80',8],
      ['Edición Especial','especiales',780,'Diseño exclusivo para celebrar momentos inolvidables.','https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=900&q=80',5],
      ['Rosas Pastel','rosas',720,'Rosas en tonos suaves y delicados.','https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=900&q=80',10],
      ['Campo Silvestre','mixtos',590,'Un arreglo natural, fresco y lleno de color.','https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=900&q=80',7],
      ['Caja Sorpresa Premium','especiales',680,'Flores cuidadosamente acomodadas en una caja de regalo.','https://images.unsplash.com/photo-1455659817273-f96807779a8a?auto=format&fit=crop&w=900&q=80',4]
     ];
     const stmt=db.prepare('INSERT INTO products(name,category,price,description,image,stock) VALUES(?,?,?,?,?,?)');
     samples.forEach(p=>stmt.run(p)); stmt.finalize();
   }
 });
});
const safeUser=u=>({id:u.id,name:u.name,email:u.email,role:u.role});
function auth(req,res,next){if(!req.session.user)return res.status(401).json({error:'Inicia sesión para continuar.'});next();}
function admin(req,res,next){if(!req.session.user||req.session.user.role!=='admin')return res.status(403).json({error:'Acceso exclusivo de administrador.'});next();}

app.get('/api/products',(req,res)=>db.all('SELECT * FROM products WHERE active=1 ORDER BY id DESC',(e,rows)=>res.json(rows||[])));
app.get('/api/session',(req,res)=>res.json({user:req.session.user||null}));
app.post('/api/register',(req,res)=>{
 const {name,email,password}=req.body||{};
 if(!name||!email||!password||password.length<8)return res.status(400).json({error:'Completa los campos. La contraseña debe tener al menos 8 caracteres.'});
 bcrypt.hash(password,10,(e,hash)=>{if(e)return res.status(500).json({error:'No se pudo procesar.'});
 db.run('INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?)',[name.trim(),email.trim().toLowerCase(),hash,'customer'],function(err){
  if(err)return res.status(409).json({error:'Ese correo ya está registrado.'});
  req.session.user={id:this.lastID,name:name.trim(),email:email.trim().toLowerCase(),role:'customer'};
  res.json({user:req.session.user});
 });});
});
app.post('/api/login',(req,res)=>{
 const {email,password}=req.body||{};
 db.get('SELECT * FROM users WHERE email=?',[String(email||'').trim().toLowerCase()],(e,u)=>{
  if(!u)return res.status(401).json({error:'Correo o contraseña incorrectos.'});
  bcrypt.compare(password||'',u.password_hash,(err,ok)=>{
   if(!ok)return res.status(401).json({error:'Correo o contraseña incorrectos.'});
   req.session.user=safeUser(u);res.json({user:req.session.user});
  });
 });
});
app.post('/api/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.post('/api/orders',auth,(req,res)=>{
 const {items,payment_method,delivery,notes}=req.body||{};
 if(!Array.isArray(items)||!items.length||!delivery)return res.status(400).json({error:'Agrega artículos y datos de entrega.'});
 db.serialize(()=>{
  let total=0, resolved=[];
  const finish=()=>{
   db.run('INSERT INTO orders(user_id,total,payment_method,delivery,notes) VALUES(?,?,?,?,?)',
   [req.session.user.id,total,payment_method||'Pago al recibir',delivery,notes||''],function(err){
    if(err)return res.status(500).json({error:'No se pudo guardar el pedido.'});
    const oid=this.lastID, stmt=db.prepare('INSERT INTO order_items(order_id,product_id,name,price,quantity) VALUES(?,?,?,?,?)');
    resolved.forEach(i=>stmt.run(oid,i.id,i.name,i.price,i.quantity));stmt.finalize();
    res.json({ok:true,orderId:oid,total});
   });
  };
  let pending=items.length, failed=false;
  items.forEach(it=>db.get('SELECT * FROM products WHERE id=? AND active=1',[Number(it.id)],(err,p)=>{
   if(failed)return;if(!p||!Number.isInteger(Number(it.quantity))||Number(it.quantity)<1||p.stock<Number(it.quantity)){
    failed=true;return res.status(400).json({error:'Un producto ya no está disponible en esa cantidad. Actualiza tu carrito.'});
   }
   resolved.push({id:p.id,name:p.name,price:p.price,quantity:Number(it.quantity)});
   total+=p.price*Number(it.quantity);
   if(--pending===0)finish();
  }));
 });
});
app.get('/api/my-orders',auth,(req,res)=>db.all('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC',[req.session.user.id],(e,r)=>res.json(r||[])));
app.get('/api/admin/orders',admin,(req,res)=>db.all(`SELECT orders.*, users.name customer, users.email FROM orders JOIN users ON users.id=orders.user_id ORDER BY orders.id DESC`,(e,r)=>res.json(r||[])));
app.patch('/api/admin/orders/:id',admin,(req,res)=>{
 const allowed=['Pendiente','Confirmado','Preparando','En camino','Entregado','Cancelado'];
 if(!allowed.includes(req.body.status))return res.status(400).json({error:'Estado no válido.'});
 db.run('UPDATE orders SET status=? WHERE id=?',[req.body.status,req.params.id],function(e){res.json({ok:this.changes>0});});
});
app.post('/api/admin/products',admin,(req,res)=>{
 const p=req.body||{};if(!p.name||!p.category||!Number.isFinite(Number(p.price))||Number(p.price)<0)return res.status(400).json({error:'Datos de producto inválidos.'});
 db.run('INSERT INTO products(name,category,price,description,image,stock) VALUES(?,?,?,?,?,?)',
 [p.name,p.category,Number(p.price),p.description||'',p.image||'',Math.max(0,Number(p.stock)||0)],function(e){
 if(e)return res.status(500).json({error:'Error al guardar.'});res.json({id:this.lastID});
 });
});
app.put('/api/admin/products/:id',admin,(req,res)=>{
 const p=req.body||{};db.run('UPDATE products SET name=?,category=?,price=?,description=?,image=?,stock=?,active=? WHERE id=?',
 [p.name,p.category,Number(p.price),p.description||'',p.image||'',Math.max(0,Number(p.stock)||0),p.active===false?0:1,req.params.id],function(e){res.json({ok:this.changes>0});});
});
app.delete('/api/admin/products/:id',admin,(req,res)=>db.run('UPDATE products SET active=0 WHERE id=?',[req.params.id],function(e){res.json({ok:this.changes>0});}));
app.get('/api/admin/stats',admin,(req,res)=>{
 db.get(`SELECT (SELECT COUNT(*) FROM products WHERE active=1) products,
 (SELECT COUNT(*) FROM orders) orders,
 (SELECT COALESCE(SUM(total),0) FROM orders WHERE status!='Cancelado') revenue,
 (SELECT COUNT(*) FROM users WHERE role='customer') customers`,(e,r)=>res.json(r||{}));
});
app.listen(PORT,()=>console.log(`DS Flower Shop en http://localhost:${PORT}`));
