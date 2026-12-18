# Firebase Auth + Firestore Setup (Suman Attendance)

## 1) Firebase Authentication (Email/Password)
Create these 6 users in Firebase Console > Authentication > Users:

1. `principal.suman22@gmail.com` (Principal)
2. `operator.suman22@gmail.com` (Computer Operator)
3. `teacher9a.suman22@gmail.com` (Teacher 9A - Jayshree Ma'am)
4. `teacher9b.suman22@gmail.com` (Teacher 9B - Sejal Ma'am)
5. `teacher10a.suman22@gmail.com` (Teacher 10A - Shailesh Sir)
6. `teacher10b.suman22@gmail.com` (Teacher 10B - Praful Sir)

Set a secure password for each (do not hardcode passwords in the app).

## 2) Firestore `users/{uid}` role documents
For each Auth user, create a document in Firestore collection `users` with document ID = that user's UID.

### Principal
```json
{
  "role": "principal",
  "name": "Shivkumar Siddappa Biradar",
  "email": "principal.suman22@gmail.com"
}
```

### Computer Operator
```json
{
  "role": "operator",
  "name": "Computer Operator",
  "email": "operator.suman22@gmail.com"
}
```

### Teacher 9A
```json
{
  "role": "teacher",
  "assignedClass": "9A",
  "name": "Jayshree Ma'am",
  "email": "teacher9a.suman22@gmail.com"
}
```

### Teacher 9B
```json
{
  "role": "teacher",
  "assignedClass": "9B",
  "name": "Sejal Ma'am",
  "email": "teacher9b.suman22@gmail.com"
}
```

### Teacher 10A
```json
{
  "role": "teacher",
  "assignedClass": "10A",
  "name": "Shailesh Sir",
  "email": "teacher10a.suman22@gmail.com"
}
```

### Teacher 10B
```json
{
  "role": "teacher",
  "assignedClass": "10B",
  "name": "Praful Sir",
  "email": "teacher10b.suman22@gmail.com"
}
```

## 3) Deploy Firestore Rules
Copy `firestore.rules` into Firebase Console > Firestore Database > Rules and publish.

Rules enforce:
- Signed-in users with a valid `users/{uid}` doc can read `students` and `attendance`
- Principal can write anytime (all classes)
- Operator can write all classes only at/after 12:15 PM IST
- Teacher can write only own `assignedClass` only at/after 12:15 PM IST

## 4) Notes
- The app shows a Login screen before dashboard access.
- Daily attendance display/history is always visible to logged-in staff.
- Marking controls are disabled in UI before 12:15 PM for non-principal users and for non-assigned teacher classes (rules also enforce server-side).
- Time window uses Asia/Kolkata (IST). Rule check uses UTC equivalent (06:45:00 UTC = 12:15:00 IST).
