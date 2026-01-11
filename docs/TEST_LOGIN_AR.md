# 🧪 اختبار تسجيل الدخول

## الخطوات:

### 1. افتح المتصفح:
```
http://localhost:3001
```

### 2. افتح Console (F12)

### 3. سجل الدخول:
```
Username: admin
Password: admin123
```

### 4. بعد تسجيل الدخول، اكتب في Console:
```javascript
console.log('Token:', localStorage.getItem('token'));
console.log('Auth:', localStorage.getItem('auth'));
```

### 5. يجب أن ترى:
```
Token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Auth: {"isAuthenticated":true,"user":{...},"token":"..."}
```

### 6. اذهب لصفحة السائقين

### 7. في Console، اكتب:
```javascript
fetch('http://localhost:5000/api/drivers', {
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('token')
  }
}).then(r => r.json()).then(console.log);
```

### 8. يجب أن ترى:
```
[]  // أو قائمة السائقين
```

---

## إذا ظهر خطأ 401:

### تحقق من:
1. Token موجود في localStorage
2. Backend يعمل على المنفذ 5000
3. JWT_SECRET صحيح في backend/.env

---

## الحل السريع:

### 1. احذف Token القديم:
```javascript
localStorage.clear();
```

### 2. سجل دخول مرة أخرى

### 3. جرب مرة أخرى

---

*استخدم هذا الدليل لاختبار المشكلة*
