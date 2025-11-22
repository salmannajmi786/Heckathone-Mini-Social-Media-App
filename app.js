const LS_USERS = "miniSocial_users";
const LS_CURRENT = "miniSocial_currentUser";
const LS_POSTS = "miniSocial_posts";
const LS_THEME = "miniSocial_theme";

const getUsers = () => JSON.parse(localStorage.getItem(LS_USERS) || "[]");
const setUsers = (users) => localStorage.setItem(LS_USERS, JSON.stringify(users));

const getCurrentUser = () => JSON.parse(localStorage.getItem(LS_CURRENT) || "null");
const setCurrentUser = (user) => localStorage.setItem(LS_CURRENT, JSON.stringify(user));
const clearCurrentUser = () => localStorage.removeItem(LS_CURRENT);

const getPosts = () => JSON.parse(localStorage.getItem(LS_POSTS) || "[]");
const setPosts = (posts) => localStorage.setItem(LS_POSTS, JSON.stringify(posts));

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const REACTIONS = ["❤️","👍","😂","😮","😡"];

/** ---------- DOM Refs ---------- **/
const authWrapper = document.getElementById("authWrapper");
const signupView = document.getElementById("signupView");
const loginView = document.getElementById("loginView");
const feedWrapper = document.getElementById("feedWrapper");

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");
const goLoginBtn = document.getElementById("goLogin");
const goSignupBtn = document.getElementById("goSignup");

const userWelcome = document.getElementById("userWelcome");
const logoutBtn = document.getElementById("logoutBtn");

const postText = document.getElementById("postText");
const postImageUrl = document.getElementById("postImageUrl");
const postBtn = document.getElementById("postBtn");

const postsFeed = document.getElementById("postsFeed");
const emptyState = document.getElementById("emptyState");

const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const themeToggle = document.getElementById("themeToggle");

const editModal = document.getElementById("editModal");
const editText = document.getElementById("editText");
const editImageUrl = document.getElementById("editImageUrl");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const saveEditBtn = document.getElementById("saveEditBtn");

let editingPostId = null;

/** ---------- Theme ---------- **/
function applyTheme(theme){
  if(theme === "light"){
    document.body.classList.add("light");
    themeToggle.textContent = "☀️";
  }else{
    document.body.classList.remove("light");
    themeToggle.textContent = "🌙";
  }
  localStorage.setItem(LS_THEME, theme);
}

themeToggle.addEventListener("click", () => {
  const isLight = document.body.classList.contains("light");
  applyTheme(isLight ? "dark" : "light");
});

/** ---------- Views ---------- **/
function showAuth(){
  authWrapper.classList.remove("hidden");
  feedWrapper.classList.add("hidden");
  userWelcome.classList.add("hidden");
  logoutBtn.classList.add("hidden");
}

function showFeed(){
  authWrapper.classList.add("hidden");
  feedWrapper.classList.remove("hidden");
  userWelcome.classList.remove("hidden");
  logoutBtn.classList.remove("hidden");
}

/** ---------- Auth ---------- **/
goLoginBtn.addEventListener("click", () => {
  signupView.classList.add("hidden");
  loginView.classList.remove("hidden");
});
goSignupBtn.addEventListener("click", () => {
  loginView.classList.add("hidden");
  signupView.classList.remove("hidden");
});

signupForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("suName").value.trim();
  const email = document.getElementById("suEmail").value.trim().toLowerCase();
  const password = document.getElementById("suPassword").value;

  const users = getUsers();
  if(users.find(u => u.email === email)){
    alert("User already exists. Please login.");
    signupView.classList.add("hidden");
    loginView.classList.remove("hidden");
    return;
  }

  users.push({ name, email, password });
  setUsers(users);
  setCurrentUser({ name, email });
  afterLogin();
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("liEmail").value.trim().toLowerCase();
  const password = document.getElementById("liPassword").value;

  const users = getUsers();
  const found = users.find(u => u.email === email && u.password === password);
  if(!found){
    alert("Invalid credentials.");
    return;
  }

  setCurrentUser({ name: found.name, email: found.email });
  afterLogin();
});

/** ---------- Logout ---------- **/
logoutBtn.addEventListener("click", () => {
  clearCurrentUser();
  postText.value = "";
  postImageUrl.value = "";
  searchInput.value = "";
  sortSelect.value = "latest";
  closeEdit();
  postsFeed.innerHTML = "";
  emptyState.classList.remove("hidden");
  showAuth();
});

/** ---------- Posts ---------- **/
function createPost(){
  const text = postText.value.trim();
  const imageUrl = postImageUrl.value.trim();

  if(!text && !imageUrl){
    alert("Write something or add an image URL.");
    return;
  }

  const current = getCurrentUser();
  const posts = getPosts();

  const post = {
    id: uid(),
    authorEmail: current.email,
    authorName: current.name,
    text,
    imageUrl,
    createdAt: Date.now(),
    reactions: REACTIONS.reduce((acc,r)=> (acc[r]=0, acc), {}),
    reactedBy: {}
  };

  posts.unshift(post);
  setPosts(posts);

  postText.value = "";
  postImageUrl.value = "";
  render();
}

postBtn.addEventListener("click", createPost);

/** Emoji Quick Insert */
document.querySelectorAll(".emoji-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    postText.value += btn.dataset.emoji;
    postText.focus();
  });
});

/** Reactions */
function toggleReaction(postId, emoji){
  const current = getCurrentUser();
  const posts = getPosts();
  const p = posts.find(x => x.id === postId);
  if(!p) return;

  const prev = p.reactedBy[current.email];

  if(prev === emoji){
    p.reactions[emoji] = Math.max(0, p.reactions[emoji]-1);
    delete p.reactedBy[current.email];
  }else{
    if(prev) p.reactions[prev] = Math.max(0, p.reactions[prev]-1);
    p.reactions[emoji] += 1;
    p.reactedBy[current.email] = emoji;
  }

  setPosts(posts);
  render();
}

function totalReactions(p){
  if(!p.reactions) return 0;
  return Object.values(p.reactions).reduce((a,b)=>a+b,0);
}

/** Delete */
function deletePost(postId){
  if(!confirm("Delete this post?")) return;
  let posts = getPosts();
  posts = posts.filter(p => p.id !== postId);
  setPosts(posts);
  render();
}

/** Edit Modal */
function openEdit(postId){
  const posts = getPosts();
  const p = posts.find(x => x.id === postId);
  if(!p) return;

  editingPostId = postId;
  editText.value = p.text || "";
  editImageUrl.value = p.imageUrl || "";
  editModal.classList.remove("hidden");
}

function closeEdit(){
  editingPostId = null;
  editModal.classList.add("hidden");
}

cancelEditBtn.addEventListener("click", closeEdit);
editModal.addEventListener("click", e => {
  if(e.target===editModal) closeEdit();
});

saveEditBtn.addEventListener("click", () => {
  if(!editingPostId) return;

  const posts = getPosts();
  const p = posts.find(x => x.id === editingPostId);
  if(!p) return;

  p.text = editText.value.trim();
  p.imageUrl = editImageUrl.value.trim();

  setPosts(posts);
  closeEdit();
  render();
});

/** Filter / Sort / Render */
function formatDate(ts){ return new Date(ts).toLocaleString(); }

function getFilteredSortedPosts(){
  let posts = getPosts();
  const q = searchInput.value.trim().toLowerCase();
  if(q) posts = posts.filter(p => (p.text||"").toLowerCase().includes(q));

  const sortBy = sortSelect.value;
  if(sortBy==="latest") posts.sort((a,b)=>b.createdAt-a.createdAt);
  else if(sortBy==="oldest") posts.sort((a,b)=>a.createdAt-b.createdAt);
  else if(sortBy==="mostReacted") posts.sort((a,b)=>totalReactions(b)-totalReactions(a));

  return posts;
}

function render(){
  const current = getCurrentUser();
  if(!current) return;

  userWelcome.textContent = `Welcome, ${current.name}`;

  const posts = getFilteredSortedPosts();
  postsFeed.innerHTML = "";
  emptyState.classList.toggle("hidden", posts.length!==0);

  posts.forEach(p => {
    if(!p.reactions){
      p.reactions = REACTIONS.reduce((acc,r)=> (acc[r]=0, acc), {});
      p.reactedBy = {};
    }
    const myReaction = p.reactedBy[current.email];

    const reactionButtons = REACTIONS.map(r=>{
      const count = p.reactions[r]||0;
      const active = myReaction===r ? "active":"";
      return `<button class="reaction-btn ${active}" data-react="${p.id}" data-emoji="${r}">${r} <span>(${count})</span></button>`;
    }).join("");

    const postEl = document.createElement("article");
    postEl.className = "post";
    postEl.innerHTML = `
      <div class="post-header">
        <div><strong>${p.authorName}</strong></div>
        <div>${formatDate(p.createdAt)}</div>
      </div>
      ${p.text? `<div class="post-text">${escapeHTML(p.text)}</div>` : ""}
      ${p.imageUrl? `<img class="post-img" src="${p.imageUrl}" alt="post image" onerror="this.style.display='none'"/>` : ""}
      <div class="post-actions">
        ${reactionButtons}
        <button class="edit-btn" data-edit="${p.id}">Edit</button>
        <button class="delete-btn" data-del="${p.id}">Delete</button>
      </div>
    `;
    postsFeed.appendChild(postEl);
  });

  document.querySelectorAll("[data-react]").forEach(btn=>btn.addEventListener("click", ()=>toggleReaction(btn.dataset.react, btn.dataset.emoji)));
  document.querySelectorAll("[data-edit]").forEach(btn=>btn.addEventListener("click", ()=>openEdit(btn.dataset.edit)));
  document.querySelectorAll("[data-del]").forEach(btn=>btn.addEventListener("click", ()=>deletePost(btn.dataset.del)));
}

function escapeHTML(str){
  return str.replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
}

searchInput.addEventListener("input", render);
sortSelect.addEventListener("change", render);

function afterLogin(){ showFeed(); render(); }

/** ---------- Init ---------- **/
(function init(){
  const theme = localStorage.getItem(LS_THEME) || "dark";
  applyTheme(theme);

  const current = getCurrentUser();
  if(current) afterLogin();
  else showAuth();
})();
