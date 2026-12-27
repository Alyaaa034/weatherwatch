const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createUser, findUserByEmail } = require("../models/userModel");

const JWT_SECRET = process.env.JWT_SECRET;

async function registerUser(name, email, password) {
  const hash = await bcrypt.hash(password, 10);
  const id = await createUser(name, email, hash);
  return { id, name, email };
}

async function loginUser(email, password) {
  const user = await findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return null;
  }
  const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, {
    expiresIn: "24h",
  });
  return { token, user: { id: user.id, name: user.name, email: user.email } };
}

module.exports = { registerUser, loginUser };
