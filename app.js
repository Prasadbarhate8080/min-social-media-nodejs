const express = require("express");
const userModel = require("./models/user");
const path = require("path");
const postModel = require("./models/post");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const port = 3000;
const app = express();

app.set("view engine", "ejs");
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.render("index");
});

app.get("/login", (req, res) => {
  res.render("login");
});

app.get("/profile", IsLogedIn, async (req, res) => {
  let user = await userModel.findOne({ email: req.user.email }).populate("posts");
  res.render("profile", { user });
  
});

app.get("/likes/:id", IsLogedIn, async (req, res) => {
  let post = await postModel.findOne({ _id: req.params.id }).populate("user");
  console.log(post.likes.indexOf(req.user.userid));
  if(post.likes.indexOf(req.user.userid)===-1){
    post.likes.push(req.user.userid);
  }
  else{   
    post.likes.splice(post.likes.indexOf(req.user.userid),1);
  }
  await post.save();
  res.redirect("/profile",);  
});

app.post("/post", IsLogedIn, async (req, res) => {
  let { content } = req.body;

  let user = await userModel.findOne({ email: req.user.email });
  let post = await postModel.create({
    user: user._id,
    content: content,
  });
  user.posts.push(post._id);
  await user.save();
  res.redirect("/profile");
});

app.get("/logout", (req, res) => {
  res.cookie("token", "");
  res.redirect("/login");
});

app.post("/register", async (req, res) => {
  let { email, password, username, name, age } = req.body;

  let user = await userModel.findOne({ email });
  
  if (user) return res.status(500).send("user already registered");

  bcrypt.genSalt(10, function (err, salt) {
    bcrypt.hash(password, salt, async (err, hash) => {
      let user = await userModel.create({
        name: name,
        username: username,
        email: email,
        age: age,
        password: hash,
      });

      token = jwt.sign({ email, username }, "secret");
      res.cookie("token", token);
      res.send("registered");
    });
  });
});

app.post("/login", async (req, res) => {
  let { email, password, username } = req.body;
  let user = await userModel.findOne({ email: email });
  if (!user) return res.status(200).send("something went wrong");

  bcrypt.compare(password, user.password, (err, result) => {
    if (result) {
      token = jwt.sign({ email, username }, "secret");
      res.cookie("token", token);
      res.status(200).redirect("profile");
    } else res.redirect("/login");
  });
});
function IsLogedIn(req, res, next) {
  if (req.cookies.token === "") res.redirect("/login");
  else {
    let data = jwt.verify(req.cookies.token, "secret");
    req.user = data;
    next();
  }
}

app.listen(port, () => {
  console.log(`app listening on port ${port}`);
});
