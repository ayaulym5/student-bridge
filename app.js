import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const C = window.SB_CONFIG;
const CONFIGURED = C && !C.SUPABASE_URL.includes("YOUR-PROJECT");
const sb = CONFIGURED ? createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;

const CATEGORIES = ["Дизайн", "Программирование", "Маркетинг", "Контент", "Другое"];
const app = document.getElementById("app");
const state = { session: null, profile: null, isAdmin: false };

// ---------- utils ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fdate = (d) => (d ? new Date(d).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" }) : "");
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
function toast(msg, err = false) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.className = "toast show" + (err ? " err" : "");
  clearTimeout(t._h); t._h = setTimeout(() => (t.className = "toast"), 3200);
}
const go = (h) => (location.hash = h);
const formData = (f) => Object.fromEntries(new FormData(f).entries());
const APP_STATUS = { pending: ["На рассмотрении", "warn"], accepted: ["Выбран(а)", "ok"], rejected: ["Отклонён", "grey"] };
const tag = ([t, c]) => `<span class="tag ${c}">${esc(t)}</span>`;
function fail(error) { console.error(error); toast(error?.message || "Ошибка", true); }

// ---------- auth ----------
async function loadSession() {
  if (!sb) return;
  const { data } = await sb.auth.getSession();
  state.session = data.session;
  state.profile = null; state.isAdmin = false;
  if (state.session) {
    const uid = state.session.user.id;
    const [{ data: p }, { data: a }] = await Promise.all([
      sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
      sb.from("admins").select("email").limit(1),
    ]);
    state.profile = p; state.isAdmin = !!a?.length;
  }
  renderNav();
}

function renderNav() {
  const p = state.profile;
  let html = `<a href="#/tasks">Задачи</a>`;
  if (!p) html += `<a href="#/login">Войти</a><a class="cta" href="#/signup/student">Регистрация</a>`;
  else {
    if (p.role === "company") html += `<a href="#/new-task">+ Задача</a>`;
    html += `<a href="#/me">Кабинет</a>`;
    if (state.isAdmin) html += `<a href="#/admin">Админ</a>`;
    html += `<a href="#" id="logout">Выйти</a>`;
  }
  const nav = document.getElementById("navLinks");
  nav.innerHTML = html;
  nav.querySelector("#logout")?.addEventListener("click", async (e) => { e.preventDefault(); await sb.auth.signOut(); await loadSession(); go("#/"); });
}

// ---------- views ----------
function setupNeeded() {
  app.innerHTML = `<div class="card setup mid"><h2>Нужно подключить базу данных</h2>
  <p>Открой <code>config.js</code> и вставь <code>SUPABASE_URL</code> и <code>SUPABASE_ANON_KEY</code> из Supabase → Project Settings → API. Пошагово всё описано в <code>README.md</code>.</p></div>`;
}

async function viewHome() {
  const [{ data: stats }, { data: tasks }] = await Promise.all([
    sb.rpc("public_stats"),
    sb.from("tasks").select("*").eq("status", "open").order("created_at", { ascending: false }).limit(6),
  ]);
  const s = stats || { students: 0, companies: 0, tasks: 0 };
  app.innerHTML = `
  <section class="hero">
    <div class="eyebrow">Платформа для студентов и компаний Алматы</div>
    <h1>Первый опыт — через реальные задачи</h1>
    <p class="lead">Компании дают небольшие практические задачи по дизайну, коду, маркетингу и контенту. Студенты выполняют их, собирают портфолио и попадают на стажировки.</p>
    <div class="row">
      <a class="btn" href="#/signup/student">Я студент</a>
      <a class="btn ghost" style="color:#fff;border-color:#2D4677" href="#/signup/company">Я компания</a>
    </div>
  </section>

  <div class="stats">
    <div class="stat"><b>${s.students}</b><span>студентов</span></div>
    <div class="stat"><b>${s.companies}</b><span>компаний</span></div>
    <div class="stat"><b>${s.tasks}</b><span>задач опубликовано</span></div>
  </div>

  <section class="section">
    <h2>Как это работает</h2>
    <div class="how">
      <div class="card"><div class="n">1</div><h3>Компания публикует задачу</h3><p class="muted">Небольшой проект на 1–2 недели: баннер, лендинг, контент-план, скрипт. Бесплатно.</p></div>
      <div class="card"><div class="n">2</div><h3>Студенты откликаются</h3><p class="muted">Компания смотрит профили, навыки и портфолио и выбирает исполнителя.</p></div>
      <div class="card"><div class="n">3</div><h3>Навыки подтверждены на практике</h3><p class="muted">Студент получает опыт и кейс в портфолио, компания — проверенного кандидата.</p></div>
    </div>
  </section>

  <section class="section split">
    <div class="card">
      <h3>Для студентов</h3>
      <ul><li>Бесплатная регистрация и профиль</li><li>Реальные задачи от компаний</li><li>Кейсы для портфолио и резюме</li><li>Всё бесплатно</li></ul>
      <a class="btn dark" href="#/signup/student">Создать профиль</a>
    </div>
    <div class="card">
      <h3>Для компаний</h3>
      <ul><li>Бесплатное размещение задач</li><li>Проверка навыков до найма</li><li>Без долгосрочных обязательств</li><li>Всё бесплатно</li></ul>
      <a class="btn dark" href="#/signup/company">Разместить задачу</a>
    </div>
  </section>

  <section class="section">
    <div class="row" style="justify-content:space-between"><h2 style="margin:0">Свежие задачи</h2><a href="#/tasks">Все задачи →</a></div>
    <div style="height:16px"></div>
    ${taskGrid(tasks)}
  </section>`;
}

function taskGrid(tasks) {
  if (!tasks?.length) return `<div class="empty">Пока нет открытых задач. Компании, разместите первую!</div>`;
  return `<div class="tasks">${tasks.map((t) => `
    <a class="card task" href="#/task/${t.id}">
      <div class="row"><span class="tag">${esc(t.category)}</span>${t.status === "closed" ? tag(["Закрыта", "grey"]) : ""}</div>
      <h3>${esc(t.title)}</h3>
      <p class="muted small" style="margin:0">${esc((t.description || "").slice(0, 140))}${(t.description || "").length > 140 ? "…" : ""}</p>
      <div class="meta">${t.company_name ? `<span>🏢 ${esc(t.company_name)}</span>` : ""}${t.deadline ? `<span>⏱ до ${fdate(t.deadline)}</span>` : ""}${t.reward ? `<span>🎁 ${esc(t.reward)}</span>` : ""}</div>
    </a>`).join("")}</div>`;
}

async function viewTasks() {
  const cat = new URLSearchParams(location.hash.split("?")[1] || "").get("c") || "";
  let q = sb.from("tasks").select("*").eq("status", "open").order("created_at", { ascending: false });
  if (cat) q = q.eq("category", cat);
  const { data, error } = await q;
  if (error) return fail(error);
  app.innerHTML = `<h1 style="font-size:36px">Задачи</h1>
    <div class="filters">
      <button class="chip ${!cat ? "on" : ""}" data-c="">Все</button>
      ${CATEGORIES.map((c) => `<button class="chip ${cat === c ? "on" : ""}" data-c="${c}">${c}</button>`).join("")}
    </div>${taskGrid(data)}`;
  app.querySelectorAll(".chip").forEach((b) => b.onclick = () => go("#/tasks" + (b.dataset.c ? "?c=" + encodeURIComponent(b.dataset.c) : "")));
}

async function viewTask(id) {
  const { data: t, error } = await sb.from("tasks").select("*").eq("id", id).maybeSingle();
  if (error || !t) { app.innerHTML = `<div class="empty">Задача не найдена</div>`; return; }
  const p = state.profile;
  const isOwner = p && p.id === t.company_id;
  let side = "";

  if (!p) {
    side = `<div class="card"><h3>Хотите выполнить задачу?</h3><p class="muted">Зарегистрируйтесь как студент — это бесплатно.</p><a class="btn" href="#/signup/student">Зарегистрироваться</a> <a class="btn ghost" href="#/login">Войти</a></div>`;
  } else if (p.role === "student") {
    const { data: mine } = await sb.from("applications").select("*").eq("task_id", id).eq("student_id", p.id).maybeSingle();
    if (mine) {
      let contact = "";
      if (mine.status === "accepted") {
        const { data: co } = await sb.from("profiles").select("contact,email,full_name").eq("id", t.company_id).maybeSingle();
        contact = `<div class="pay" style="margin-top:12px"><b>Компания выбрала вас! 🎉</b><br>Свяжитесь с ними: ${esc(co?.contact || "")} ${esc(co?.email || "")}</div>`;
      }
      side = `<div class="card"><h3>Вы откликнулись</h3>${tag(APP_STATUS[mine.status])}<p class="muted small" style="margin-top:10px">${esc(mine.message)}</p>${contact}</div>`;
    }
    else if (t.status === "open") side = `<form class="card" id="applyF"><h3>Откликнуться</h3>
      <label>Почему вы подходите? Ссылка на похожие работы</label>
      <textarea name="message" required placeholder="Коротко о себе, опыт, ссылка на портфолио"></textarea>
      <div style="height:12px"></div><button class="btn">Отправить отклик</button></form>`;
  }

  let applicants = "";
  if (isOwner || state.isAdmin) {
    const { data: apps } = await sb.from("applications").select("*, student:profiles!applications_student_id_fkey(*)").eq("task_id", id).order("created_at");
    applicants = `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Отклики (${apps?.length || 0})</h3>
      ${isOwner ? `<button class="btn sm ghost" id="toggleT">${t.status === "open" ? "Закрыть задачу" : "Открыть снова"}</button>` : ""}</div>
      <div style="height:12px"></div>
      ${!apps?.length ? `<div class="empty">Пока нет откликов. Поделитесь ссылкой на задачу со студентами.</div>` : `<div class="list">${apps.map((a) => studentCard(a)).join("")}</div>`}</div>`;
  }

  app.innerHTML = `<div class="mid">
    <a href="#/tasks" class="small">← Все задачи</a><div style="height:12px"></div>
    <div class="card">
      <div class="row"><span class="tag">${esc(t.category)}</span>${t.status === "closed" ? tag(["Закрыта", "grey"]) : tag(["Открыта", "ok"])}</div>
      <h1 style="font-size:32px;margin-top:12px">${esc(t.title)}</h1>
      <div class="meta" style="margin-bottom:16px">${t.company_name ? `<span>🏢 ${esc(t.company_name)}</span>` : ""}${t.deadline ? `<span>⏱ до ${fdate(t.deadline)}</span>` : ""}${t.reward ? `<span>🎁 ${esc(t.reward)}</span>` : ""}<span>📅 ${fdate(t.created_at)}</span></div>
      <p style="white-space:pre-wrap">${esc(t.description)}</p>
      <button class="btn sm ghost" id="shareT">Скопировать ссылку</button>
    </div>
    ${side}${applicants}</div>`;

  app.querySelector("#shareT").onclick = () => { navigator.clipboard?.writeText(location.href); toast("Ссылка скопирована"); };
  app.querySelector("#applyF")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error } = await sb.from("applications").insert({ task_id: t.id, student_id: p.id, message: formData(e.target).message });
    if (error) return fail(error);
    toast("Отклик отправлен!"); viewTask(id);
  });
  app.querySelector("#toggleT")?.addEventListener("click", async () => {
    const { error } = await sb.from("tasks").update({ status: t.status === "open" ? "closed" : "open" }).eq("id", t.id);
    if (error) return fail(error); viewTask(id);
  });
  app.querySelectorAll("[data-accept]").forEach((b) => b.onclick = () => acceptApp(t, Number(b.dataset.accept)));
  app.querySelectorAll("[data-reject]").forEach((b) => b.onclick = async () => {
    const { error } = await sb.from("applications").update({ status: "rejected" }).eq("id", b.dataset.reject);
    if (error) return fail(error); viewTask(id);
  });
}

function studentCard(a) {
  const s = a.student || {};
  const url = safeUrl(s.portfolio_url);
  return `<div class="item" style="align-items:flex-start">
    <div style="flex:1;min-width:220px">
      <b>${esc(s.full_name || "Студент")}</b> ${s.verified ? `<span class="badge-v">✓ Проверен</span>` : ""} ${tag(APP_STATUS[a.status])}
      <div class="muted small">${esc(s.university || "")}${s.skills ? " · " + esc(s.skills) : ""}</div>
      ${url ? `<div class="small"><a href="${esc(url)}" target="_blank" rel="noopener">Портфолио ↗</a></div>` : ""}
      <p class="small" style="margin:8px 0 0;white-space:pre-wrap">${esc(a.message)}</p>
      ${a.status === "accepted" ? `<div class="small" style="margin-top:6px">📧 ${esc(s.email || "")}</div>` : ""}
    </div>
    ${a.status === "pending" ? `<div class="row"><button class="btn sm ok" data-accept="${a.id}">Выбрать</button><button class="btn sm bad" data-reject="${a.id}">Отклонить</button></div>` : ""}
  </div>`;
}

async function acceptApp(task, appId) {
  if (!confirm("Выбрать этого студента? Вы увидите его контакты, а он — ваши.")) return;
  const { error } = await sb.from("applications").update({ status: "accepted" }).eq("id", appId);
  if (error) return fail(error);
  toast("Студент выбран! Свяжитесь с ним по почте"); viewTask(task.id);
}

function viewSignup(role) {
  if (state.profile) return go("#/me");
  role = role === "company" ? "company" : "student";
  app.innerHTML = `<div class="narrow"><form class="card" id="f">
    <div class="tabs"><button type="button" class="${role === "student" ? "on" : ""}" data-r="student">Я студент</button><button type="button" class="${role === "company" ? "on" : ""}" data-r="company">Я компания</button></div>
    <h2>${role === "student" ? "Регистрация студента" : "Регистрация компании"}</h2>
    <p class="muted">${role === "student" ? "Бесплатно. Получайте реальные задачи и собирайте портфолио." : "Бесплатно. Публикуйте задачи и проверяйте студентов на практике."}</p>
    ${role === "company" ? `<label>Название компании</label><input name="company_name" required>` : ""}
    <label>${role === "company" ? "Ваше имя" : "Имя и фамилия"}</label><input name="full_name" required>
    <label>Email</label><input name="email" type="email" required autocomplete="email">
    <label>Пароль (мин. 6 символов)</label><input name="password" type="password" minlength="6" required autocomplete="new-password">
    <div style="height:18px"></div><button class="btn" style="width:100%">Создать аккаунт</button>
    <p class="small muted" style="margin-top:14px;text-align:center">Уже есть аккаунт? <a href="#/login">Войти</a></p>
  </form></div>`;
  app.querySelectorAll("[data-r]").forEach((b) => b.onclick = () => go("#/signup/" + b.dataset.r));
  app.querySelector("#f").onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button.btn"); btn.disabled = true;
    const d = formData(e.target);
    const { data, error } = await sb.auth.signUp({
      email: d.email.trim(), password: d.password,
      options: { data: { role, full_name: d.full_name, company_name: d.company_name || null }, emailRedirectTo: location.origin + location.pathname + "#/me" },
    });
    btn.disabled = false;
    if (error) return fail(error);
    if (!data.session) {
      app.innerHTML = `<div class="narrow card"><h2>Проверьте почту 📬</h2><p>Мы отправили письмо на <b>${esc(d.email)}</b>. Нажмите на ссылку в письме, чтобы подтвердить аккаунт.</p></div>`;
      return;
    }
    await loadSession(); toast("Добро пожаловать!"); go("#/me?welcome=1");
  };
}

function viewLogin() {
  if (state.profile) return go("#/me");
  app.innerHTML = `<div class="narrow"><form class="card" id="f">
    <h2>Вход</h2>
    <label>Email</label><input name="email" type="email" required autocomplete="email">
    <label>Пароль</label><input name="password" type="password" required autocomplete="current-password">
    <div style="height:18px"></div><button class="btn" style="width:100%">Войти</button>
    <p class="small muted" style="margin-top:14px;text-align:center">Нет аккаунта? <a href="#/signup/student">Регистрация</a> · <a href="#" id="reset">Забыли пароль?</a></p>
  </form></div>`;
  app.querySelector("#f").onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(e.target);
    const { error } = await sb.auth.signInWithPassword({ email: d.email.trim(), password: d.password });
    if (error) return fail(error.message.includes("Invalid") ? { message: "Неверный email или пароль" } : error);
    await loadSession(); go("#/me");
  };
  app.querySelector("#reset").onclick = async (e) => {
    e.preventDefault();
    const email = app.querySelector("[name=email]").value.trim();
    if (!email) return toast("Введите email выше", true);
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + "#/me" });
    if (error) return fail(error); toast("Письмо для сброса пароля отправлено");
  };
}

async function viewMe() {
  const p = state.profile;
  if (!p) return go("#/login");
  const tab = new URLSearchParams(location.hash.split("?")[1] || "").get("t") || (p.role === "company" ? "tasks" : "apps");
  const welcome = location.hash.includes("welcome=1");
  const tabs = p.role === "company"
    ? [["tasks", "Мои задачи"], ["profile", "Профиль"]]
    : [["apps", "Мои отклики"], ["profile", "Профиль"]];

  let body = "";
  if (tab === "profile") body = profileForm(p);
  else if (tab === "tasks") {
    const { data } = await sb.from("tasks").select("*, applications(count)").eq("company_id", p.id).order("created_at", { ascending: false });
    body = `<div class="row" style="justify-content:space-between;margin-bottom:12px"><span class="muted">Задач: ${data?.length || 0}</span><a class="btn sm" href="#/new-task">+ Новая задача</a></div>
      ${!data?.length ? `<div class="empty">У вас пока нет задач. <a href="#/new-task">Разместите первую</a> — это бесплатно.</div>` :
      `<div class="list">${data.map((t) => `<a class="item" href="#/task/${t.id}" style="color:inherit"><div><b>${esc(t.title)}</b><div class="muted small">${esc(t.category)} · ${fdate(t.created_at)}</div></div><div class="row"><span class="tag">${t.applications?.[0]?.count || 0} откл.</span>${t.status === "open" ? tag(["Открыта", "ok"]) : tag(["Закрыта", "grey"])}</div></a>`).join("")}</div>`}`;
  } else {
    const { data } = await sb.from("applications").select("*, task:tasks(*)").eq("student_id", p.id).order("created_at", { ascending: false });
    body = !data?.length ? `<div class="empty">Вы ещё не откликались. <a href="#/tasks">Посмотрите открытые задачи</a></div>` :
      `<div class="list">${data.map((a) => `<a class="item" href="#/task/${a.task_id}" style="color:inherit"><div><b>${esc(a.task?.title)}</b><div class="muted small">${esc(a.task?.company_name || "")} · ${fdate(a.created_at)}</div></div>${tag(APP_STATUS[a.status])}</a>`).join("")}</div>`;
  }

  const needsProfile = p.role === "student" ? !p.skills : !p.contact;
  app.innerHTML = `<div class="mid">
    ${welcome ? `<div class="card" style="background:#E8F0FF;border-color:#CFE0FF;margin-bottom:16px"><b>Аккаунт создан 🎉</b> ${p.role === "student" ? "Заполните профиль — компании смотрят навыки и портфолио." : "Разместите первую задачу — это бесплатно."}</div>` : ""}
    <h1 style="font-size:32px">${esc(p.role === "company" ? p.company_name || p.full_name : p.full_name)} ${p.verified ? `<span class="badge-v">✓ Проверен</span>` : ""}</h1>
    <p class="muted">${p.role === "company" ? "Кабинет компании" : "Кабинет студента"} · ${esc(p.email)}</p>
    ${needsProfile && tab !== "profile" ? `<div class="card setup" style="margin:12px 0;padding:14px 18px">Профиль заполнен не полностью. <a href="#/me?t=profile">Заполнить</a></div>` : ""}
    <div class="tabs">${tabs.map(([k, l]) => `<button data-t="${k}" class="${k === tab ? "on" : ""}">${l}</button>`).join("")}</div>
    ${body}</div>`;

  app.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => go("#/me?t=" + b.dataset.t));
  app.querySelector("#profileF")?.addEventListener("submit", saveProfile);
}

function profileForm(p) {
  if (p.role === "company") return `<form class="card" id="profileF">
    <label>Название компании</label><input name="company_name" value="${esc(p.company_name)}" required>
    <label>Контактное лицо</label><input name="full_name" value="${esc(p.full_name)}">
    <label>Контакт для студентов (Telegram / телефон / сайт)</label><input name="contact" value="${esc(p.contact)}">
    <label>О компании</label><textarea name="about">${esc(p.about)}</textarea>
    <div style="height:16px"></div><button class="btn">Сохранить</button></form>`;
  return `<form class="card" id="profileF">
    <div class="grid2"><div><label>Имя и фамилия</label><input name="full_name" value="${esc(p.full_name)}" required></div>
    <div><label>Университет, курс</label><input name="university" value="${esc(p.university)}" placeholder="Narxoz, 3 курс"></div></div>
    <label>Навыки (через запятую)</label><input name="skills" value="${esc(p.skills)}" placeholder="Figma, SMM, Python, монтаж">
    <label>Ссылка на портфолио / Behance / GitHub</label><input name="portfolio_url" type="url" value="${esc(p.portfolio_url)}" placeholder="https://">
    <label>О себе</label><textarea name="about" placeholder="Чем хотите заниматься, какой опыт есть">${esc(p.about)}</textarea>
    <div style="height:16px"></div><button class="btn">Сохранить</button></form>`;
}

async function saveProfile(e) {
  e.preventDefault();
  const d = formData(e.target);
  const { error } = await sb.from("profiles").update(d).eq("id", state.profile.id);
  if (error) return fail(error);
  await loadSession(); toast("Профиль сохранён"); viewMe();
}

function viewNewTask() {
  const p = state.profile;
  if (!p) return go("#/signup/company");
  if (p.role !== "company") { app.innerHTML = `<div class="empty">Публиковать задачи могут только компании.</div>`; return; }
  app.innerHTML = `<div class="mid"><form class="card" id="f">
    <h2>Новая задача</h2><p class="muted">Небольшой практический проект на 1–2 недели. Размещение бесплатное.</p>
    <label>Название</label><input name="title" required placeholder="Например: дизайн 3 баннеров для Instagram">
    <div class="grid2"><div><label>Категория</label><select name="category">${CATEGORIES.map((c) => `<option>${c}</option>`).join("")}</select></div>
    <div><label>Срок</label><input name="deadline" type="date"></div></div>
    <label>Описание задачи и что должно получиться</label><textarea name="description" required style="min-height:160px"></textarea>
    <label>Вознаграждение (необязательно)</label><input name="reward" placeholder="Оплата, рекомендательное письмо, стажировка…">
    <div style="height:18px"></div><button class="btn">Опубликовать</button></form></div>`;
  app.querySelector("#f").onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(e.target);
    if (!d.deadline) delete d.deadline;
    const { data, error } = await sb.from("tasks").insert({ ...d, company_id: p.id, company_name: p.company_name || p.full_name }).select().single();
    if (error) return fail(error);
    toast("Задача опубликована!"); go(`#/task/${data.id}`);
  };
}

// ---------- admin ----------
async function viewAdmin() {
  if (!state.isAdmin) { app.innerHTML = `<div class="empty">Нет доступа. Добавьте свой email в таблицу <code>admins</code> в Supabase.</div>`; return; }
  const tab = new URLSearchParams(location.hash.split("?")[1] || "").get("t") || "users";
  const { data: s, error } = await sb.rpc("admin_stats");
  if (error) return fail(error);

  const days = s.signups_by_day || [];
  const max = Math.max(1, ...days.map((d) => d.students + d.companies));
  const chart = days.length ? `<div class="bars">${days.slice(-30).map((d) => `<div class="b" title="${d.day}: ${d.students} студ., ${d.companies} комп.">
      <span>${d.students + d.companies}</span>
      <div style="width:100%;display:flex;flex-direction:column;justify-content:flex-end;height:100px">
        <i class="c" style="height:${(d.companies / max) * 100}px"></i><i style="height:${(d.students / max) * 100}px;border-radius:${d.companies ? 0 : "6px 6px 0 0"}"></i></div>
      <span>${d.day.slice(5)}</span></div>`).join("")}</div>
      <div class="row small muted" style="margin-top:8px"><span><span class="tag">■</span> студенты</span><span><span class="tag" style="background:var(--navy);color:#fff">■</span> компании</span></div>` : `<div class="empty">Пока нет регистраций</div>`;

  let body = "";
  if (tab === "apps") {
    const { data } = await sb.from("applications").select("*, student:profiles!applications_student_id_fkey(full_name,email), task:tasks(title,company_name)").order("created_at", { ascending: false });
    body = `<div class="tablewrap"><table><tr><th>Дата</th><th>Студент</th><th>Задача</th><th>Компания</th><th>Статус</th></tr>
      ${(data || []).map((a) => `<tr><td>${fdate(a.created_at)}</td><td>${esc(a.student?.full_name)}<div class="muted small">${esc(a.student?.email)}</div></td><td><a href="#/task/${a.task_id}">${esc(a.task?.title)}</a></td><td>${esc(a.task?.company_name)}</td><td>${tag(APP_STATUS[a.status])}</td></tr>`).join("")}</table></div>
      ${!data?.length ? `<div class="empty">Откликов пока нет</div>` : ""}`;
  } else if (tab === "users") {
    const { data } = await sb.from("profiles").select("*").order("created_at", { ascending: false });
    body = `<div class="tablewrap"><table><tr><th>Дата</th><th>Имя / компания</th><th>Email</th><th>Роль</th><th>Навыки / контакт</th></tr>
      ${(data || []).map((u) => `<tr><td>${fdate(u.created_at)}</td><td>${esc(u.company_name || u.full_name)} ${u.verified ? `<span class="badge-v">✓</span>` : ""}</td><td>${esc(u.email)}</td><td>${u.role === "company" ? tag(["Компания", "grey"]) : tag(["Студент", ""])}</td><td class="small">${esc(u.skills || u.contact || u.university || "")}</td></tr>`).join("")}</table></div>`;
  } else {
    const { data } = await sb.from("tasks").select("*, applications(count)").order("created_at", { ascending: false });
    body = `<div class="tablewrap"><table><tr><th>Дата</th><th>Задача</th><th>Компания</th><th>Отклики</th><th>Статус</th></tr>
      ${(data || []).map((t) => `<tr><td>${fdate(t.created_at)}</td><td><a href="#/task/${t.id}">${esc(t.title)}</a><div class="muted small">${esc(t.category)}</div></td><td>${esc(t.company_name)}</td><td>${t.applications?.[0]?.count || 0}</td><td>${t.status}</td></tr>`).join("")}</table></div>`;
  }

  app.innerHTML = `
    <div class="row" style="justify-content:space-between;align-items:flex-end;margin-bottom:16px">
      <div><h1 style="font-size:32px;margin:0">Статистика Student Bridge</h1><p class="muted" style="margin:4px 0 0">Данные на ${new Date().toLocaleString("ru-RU")}</p></div>
      <div class="row"><button class="btn sm ghost" data-csv="profiles">CSV: пользователи</button><button class="btn sm ghost" data-csv="applications">CSV: отклики</button><button class="btn sm ghost" data-csv="tasks">CSV: задачи</button></div>
    </div>
    <div class="kpis">
      <div class="kpi hl"><span>Пользователей всего</span><b>${s.users}</b></div>
      <div class="kpi"><span>Студентов</span><b>${s.students}</b></div>
      <div class="kpi"><span>Компаний</span><b>${s.companies}</b></div>
      <div class="kpi"><span>Задач</span><b>${s.tasks}</b></div>
      <div class="kpi"><span>Откликов</span><b>${s.applications}</b></div>
      <div class="kpi hl"><span>Успешных подборов</span><b>${s.accepted}</b></div>
      <div class="kpi"><span>Компаний с задачами</span><b>${s.active_companies}</b></div>
      <div class="kpi"><span>Студентов с откликами</span><b>${s.active_students}</b></div>
    </div>
    <div class="card" style="margin-bottom:16px"><h3>Регистрации по дням</h3>${chart}</div>
    <div class="tabs">${[["users", "Пользователи"], ["apps", "Отклики"], ["tasks", "Задачи"]].map(([k, l]) => `<button data-t="${k}" class="${k === tab ? "on" : ""}">${l}</button>`).join("")}</div>
    <div class="card">${body}</div>`;

  app.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => go("#/admin?t=" + b.dataset.t));
  app.querySelectorAll("[data-csv]").forEach((b) => b.onclick = () => exportCsv(b.dataset.csv));
}

async function exportCsv(table) {
  const { data, error } = await sb.from(table).select("*").order("created_at");
  if (error) return fail(error);
  if (!data.length) return toast("Нет данных", true);
  const cols = Object.keys(data[0]);
  const csv = "﻿" + [cols.join(";"), ...data.map((r) => cols.map((c) => `"${String(r[c] ?? "").replace(/"/g, '""')}"`).join(";"))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `student-bridge-${table}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

// ---------- router ----------
async function route() {
  if (!CONFIGURED) return setupNeeded();
  const h = location.hash.replace(/^#/, "").split("?")[0] || "/";
  const parts = h.split("/").filter(Boolean);
  window.scrollTo(0, 0);
  try {
    switch (parts[0]) {
      case undefined: return await viewHome();
      case "tasks": return await viewTasks();
      case "task": return await viewTask(Number(parts[1]));
      case "signup": return viewSignup(parts[1]);
      case "login": return viewLogin();
      case "me": return await viewMe();
      case "new-task": return viewNewTask();
      case "admin": return await viewAdmin();
      default: return await viewHome();
    }
  } catch (e) { fail(e); }
}

document.getElementById("supportLink").href = C?.SUPPORT_LINK || "#";
window.addEventListener("hashchange", route);
if (sb) sb.auth.onAuthStateChange((evt) => { if (evt === "SIGNED_IN" || evt === "SIGNED_OUT") loadSession(); });
await loadSession();
route();
