import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  updateDoc,
  doc,
  setDoc 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyBWW5kT1GqpIGou84aOfmo3y0osUd7rRQ",
  authDomain: "zchat-7b59a.firebaseapp.com",
  projectId: "zchat-7b59a",
  storageBucket: "zchat-7b59a.firebasestorage.app",
  messagingSenderId: "391204652656",
  appId: "1:391204652656:web:7c88d2bfb7ca2261ecd6b5"};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
import { signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
async function loginAnonymously() {
  try {
    const userCredential = await signInAnonymously(auth);
    const user = userCredential.user;
    console.log("Logged in as anonymous:", user.uid);

    const userRef = doc(db, "users", user.uid);
    await setDoc(userRef, {
      name: "Anonymous",
      photo: `https://i.pravatar.cc/150?u=${Math.floor(Math.random()*1000)}`,
      online: true
    }, { merge: true });
  } catch(err) {
    console.error("Anonymous login failed:", err);
  }
}

// Run the function
loginAnonymously();
// UI Elements
const chatsPage = document.getElementById("home-screen");
const chatScreen = document.getElementById("chat-screen");
const userList = document.getElementById("user-list");
const msgBox = document.getElementById("message-box");
const msgInput = document.getElementById("msg-input");
const sendBtn = document.getElementById("send-btn");
const backBtn = document.getElementById("back-btn");

let currentChatUser = null;

// --- FUNCTIONS ---

// Generate unique chat id between 2 users
function getChatId(uid) {
  if (!auth.currentUser) return null;
  const myId = auth.currentUser.uid;
  return myId < uid ? `${myId}_${uid}` : `${uid}_${myId}`;
}

function loadContacts() {
  const usersRef = collection(db, "users");

  onSnapshot(usersRef, snapshot => {
    userList.innerHTML = "";

    snapshot.forEach(docSnap => {
      const user = docSnap.data();
      const uid = docSnap.id;

      if (uid === auth.currentUser.uid) return; // skip self

      userList.innerHTML += `
        <div class="user-card" onclick="startChat('${uid}','${user.name}','${user.photo}')">
          <div class="profile-pic-container">
            <img src="${user.photo}" class="profile-pic">
          </div>
          <div class="user-info">
            <h3>${user.name}</h3>
            <p>${user.online ? "Online" : "Offline"}</p>
          </div>
        </div>
      `;
    });
  });
}

// Start chat with selected user
function startChat(uid, name, img) {
  currentChatUser = uid;

  chatsPage.classList.add("hidden");
  chatScreen.classList.remove("hidden");

  document.getElementById("chat-with-name").innerText = name;
  document.getElementById("chat-avatar").src = img;

  loadMessages(uid);
}

// Load messages real-time
function loadMessages(uid) {
if (!auth.currentUser || !currentChatUser) return;
  const chatId = getChatId(uid);
  const q = query(collection(db, "messages"), where("chatId", "==", chatId), orderBy("time", "asc"));

  onSnapshot(q, snapshot => {
    msgBox.innerHTML = "";

    snapshot.forEach(docSnap => {
      const msg = docSnap.data();
      const div = document.createElement("div");
      div.className = msg.sender === auth.currentUser.uid ? "msg sent" : "msg received";
      div.innerText = msg.text;
      msgBox.appendChild(div);
    });

    msgBox.scrollTop = msgBox.scrollHeight;
  });
}

// Send message
sendBtn.addEventListener("click", async () => {
  if (!msgInput.value.trim() || !currentChatUser) return;

  const chatId = getChatId(currentChatUser);

  await addDoc(collection(db, "messages"), {
    chatId: chatId,
    sender: auth.currentUser.uid,
    text: msgInput.value,
    time: serverTimestamp()
  });

  msgInput.value = "";
});

// Back button
backBtn.addEventListener("click", () => {
  chatScreen.classList.add("hidden");
  chatsPage.classList.remove("hidden");
});

// Online status
onAuthStateChanged(auth, async (user) => {
  if (user) {
    await updateDoc(doc(db, "users", user.uid), { online: true });
    loadContacts();
  }
});

// Offline when leaving
window.addEventListener("beforeunload", async () => {
  if (auth.currentUser) {
    await updateDoc(doc(db, "users", auth.currentUser.uid), { online: false });
  }
});

// Menu & search placeholders
document.querySelector(".fa-bars").addEventListener("click", () => alert("Menu coming soon"));
document.querySelector(".fa-magnifying-glass").addEventListener("click", () => alert("Search coming soon"));

// Contacts filter
document.querySelector(".fa-user").addEventListener("click", () => loadContacts());

// Make functions global for onclick HTML
window.startChat = startChat;
window.loadContacts = loadContacts;