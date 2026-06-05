# Test Credentials - Iraqi Generator Management Platform

## Authentication
- Method: Emergent-managed Google OAuth (no app-managed passwords)
- Login URL: `/login` then click "تسجيل الدخول بحساب Google"
- Google redirects to `auth.emergentagent.com`, then back with `#session_id=...`

## Test Auth Pattern (for backend testing)
Backend session lookup uses `session_token` field.

```bash
# Create test user + session
mongosh --eval "
use('test_database');
var userId = 'user_testdemo01';
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'demo.tester@example.com',
  name: 'مستخدم تجريبي',
  picture: 'https://ui-avatars.com/api/?name=Demo',
  role: 'admin',
  created_at: new Date().toISOString()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
"
```

Then use `curl -H "Authorization: Bearer <TOKEN>" $BACKEND/api/auth/me`.

## App Roles
- admin (default for first-login)
- owner, accountant, collector, technician, subscriber

## Demo Data
Calling `POST /api/dev/seed` (authenticated) seeds 3 generators and 8 subscribers in Baghdad areas (الكرادة, الجادرية). This is invoked automatically once after first login.
