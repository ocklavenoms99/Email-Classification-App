import User from "../models/User.js";

export const createOrUpdateUser = async (req, res) => {
  try {
    const { googleId, name, email, photo, phone, dob, notificationsEnabled } = req.body;
    let user = await User.findOne({ googleId });

    if (!user) {
      user = new User({ googleId, name, email, photo, phone, dob, notificationsEnabled });
    } else {
      user.name = name;
      user.email = email;
      user.photo = photo;
      if (phone !== undefined) user.phone = phone;
      if (dob !== undefined) user.dob = dob;
      if (notificationsEnabled !== undefined) user.notificationsEnabled = notificationsEnabled;
    }

    await user.save();
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getUsers = async (req, res) => {
  const users = await User.find();
  res.json(users);
};
