require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const Registration = mongoose.model('Registration', new mongoose.Schema({
  name:    { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
  email:   { type: String, required: [true, 'Email is required'], trim: true, lowercase: true,
             unique: true, match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'] },
  phone:   { type: String, required: [true, 'Phone is required'],
             match: [/^\d{10}$/, 'Phone must be 10 digits'] },
  course:  { type: String, required: [true, 'Choose a course'],
             enum: ['Web Development', 'Data Science', 'Mobile Apps'] },
  message: { type: String, trim: true, maxlength: 500 }
}, { timestamps: true }));

// Only accept these fields from the browser
const pick = ({ name, email, phone, course, message } = {}) =>
  ({ name, email, phone, course, message });

// Pass async errors to the error handler
const handle = fn => (req, res, next) => fn(req, res).catch(next);
const found = (res, doc) =>
  doc ? res.json(doc) : res.status(404).json({ error: 'Record not found' });

app.get('/api/registrations', handle(async (req, res) =>
  res.json(await Registration.find().sort({ createdAt: -1 }))));

app.post('/api/registrations', handle(async (req, res) =>
  res.status(201).json(await Registration.create(pick(req.body)))));

app.put('/api/registrations/:id', handle(async (req, res) =>
  found(res, await Registration.findByIdAndUpdate(
    req.params.id, pick(req.body), { new: true, runValidators: true }))));

app.delete('/api/registrations/:id', handle(async (req, res) =>
  found(res, await Registration.findByIdAndDelete(req.params.id))));

app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'This email is already registered' });
  if (err.name === 'ValidationError')
    return res.status(400).json({ error: Object.values(err.errors).map(e => e.message).join('. ') });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid value or ID' });
  console.error(err);
  res.status(err.status || 500).json({ error: 'Something went wrong' });
});

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    const port = process.env.PORT || 3000;
    app.listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}`));
  })
  .catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
