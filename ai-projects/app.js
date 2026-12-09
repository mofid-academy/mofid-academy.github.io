import { configuration } from './config.js';

const $ = (id) => document.getElementById(id);
const connected = Boolean(configuration.url && configuration.publishableKey);
const demo = !connected;
const formatDate = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' });
const number = new Intl.NumberFormat('fa-IR');
const readFields = 'id,title,description,url,author_id,author_name,created_at';
const lists = { ai_projects: [], ai_updates: [], ai_comments: [] };
const demoUser = { id: 'demo', user_metadata: { user_name: 'عضو نمونه' } };
let client;
let user;
let member = false;
let active;
let mode;
let parent;
let routeVersion = 0;

function make(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function setMessage(id, message) {
  $(id).textContent = message;
  $(id).hidden = !message;
}

function showEmpty(container, label) {
  container.replaceChildren(make('p', label, 'empty'));
}

function safeLink(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function externalLink(node, value) {
  const href = safeLink(value);
  node.hidden = !href;
  if (!href) return;
  node.href = href;
  node.target = '_blank';
  node.rel = 'noopener noreferrer';
}

function projectUrl(id) {
  const url = new URL('./', location.href);
  if (id) url.searchParams.set('project', id);
  return url.href;
}

function name() {
  return String(user?.user_metadata?.user_name || user?.user_metadata?.name || 'کاربر').slice(0, 100);
}

function seedDemo() {
  const recent = (days) => new Date(Date.now() - days * 86400000).toISOString();
  lists.ai_projects = [
    ['sample-rag', 'دستیار پرسش و پاسخ اسناد', 'جست‌وجو و پاسخ‌گویی فارسی بر اساس اسناد یک مجموعه.', 'سارا احمدی', 'https://github.com/topics/retrieval-augmented-generation'],
    ['sample-text', 'تحلیل بازخورد فارسی', 'دسته‌بندی نظرهای فارسی با مدل پردازش زبان طبیعی.', 'علی رضایی', 'https://github.com/topics/persian-nlp'],
    ['sample-vision', 'تشخیص تصویر با مدل سبک', 'آزمایش یک مدل سبک برای طبقه‌بندی تصاویر.', 'مریم کریمی', 'https://github.com/topics/image-classification'],
  ].map(([id, title, description, author_name, url], index) => ({
    id, title, description, author_name, url, author_id: demoUser.id, created_at: recent(index + 1),
  }));
  lists.ai_updates = [{
    id: 'sample-update', project_id: 'sample-rag', title: 'نسخهٔ آزمایشی آماده شد',
    body: 'جست‌وجوی اسناد فارسی اضافه شد و مرحلهٔ بعد ارزیابی کیفیت پاسخ‌هاست.',
    author_name: 'سارا احمدی', created_at: recent(1),
  }];
  lists.ai_comments = [{
    id: 'sample-comment', project_id: 'sample-rag', body: 'می‌شود چند سؤال نمونه و جوابشان را به گزارش اضافه کنید؟',
    author_name: 'نیما', created_at: recent(1),
  }];
  try {
    Object.assign(lists, JSON.parse(localStorage.getItem('mofid-ai-projects-demo') || '{}'));
  } catch {
    // The preview still works without browser storage.
  }
}

async function read(table, fields, projectId) {
  if (!client) {
    return lists[table].filter((item) => !projectId || item.project_id === projectId);
  }
  let query = client.from(table).select(fields).order('created_at', { ascending: table === 'ai_comments' });
  if (projectId) query = query.eq('project_id', projectId);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

async function publish(table, entry) {
  if (demo) {
    const id = crypto.randomUUID();
    const item = { ...entry, id, author_id: user.id, author_name: name(), created_at: new Date().toISOString() };
    if (table === 'ai_comments') lists[table].push(item);
    else lists[table].unshift(item);
    try {
      localStorage.setItem('mofid-ai-projects-demo', JSON.stringify(lists));
    } catch {
      // Keep the current in-memory preview available.
    }
    return id;
  }
  const { data, error } = await client.from(table).insert(entry).select('id').single();
  if (error) throw error;
  return data.id;
}

function normalize(text) {
  return String(text).normalize('NFKC').toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ');
}

function renderBoard(projects) {
  const query = normalize($('search').value.trim());
  const found = projects.filter((project) => normalize([project.title, project.description, project.author_name].join(' ')).includes(query));
  $('count').textContent = number.format(found.length);
  if (!found.length) {
    showEmpty($('projects'), query ? 'پروژه‌ای پیدا نشد.' : 'هنوز پروژه‌ای ثبت نشده است.');
    return;
  }
  const rows = found.map((project) => {
    const card = $('project-card').content.cloneNode(true);
    const title = card.querySelector('.card-link');
    title.textContent = project.title;
    title.href = projectUrl(project.id);
    card.querySelector('.project-icon').textContent = project.title.trim().charAt(0);
    card.querySelector('.description').textContent = project.description;
    card.querySelector('.author').textContent = project.author_name;
    card.querySelector('.date').textContent = formatDate.format(new Date(project.created_at));
    externalLink(card.querySelector('.external'), project.url);
    return card;
  });
  $('projects').replaceChildren(...rows);
}

function resetReply() {
  parent = null;
  $('comment-label').textContent = 'نظر شما';
  $('cancel-reply').hidden = true;
}

function renderDetail(project, updates, comments) {
  const heading = make('h1', project.title);
  const description = make('p', project.description, 'description');
  const author = make('p', project.author_name, 'muted');
  const actions = make('div', '', 'actions');
  const source = make('a', 'باز کردن لینک پروژه ↗', 'button primary');
  externalLink(source, project.url);
  const share = make('button', 'کپی لینک صفحه', 'button secondary');
  share.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(projectUrl(project.id));
      share.textContent = 'کپی شد';
    } catch {
      setMessage('alert', 'لینک صفحه را از نوار آدرس کپی کنید.');
    }
  });
  actions.append(source, share);
  $('project-header').replaceChildren(heading, description, author, actions);
  $('new-update').hidden = !(member && project.author_id === user?.id);
  $('comment-form').hidden = !user;
  $('comment-guest').hidden = Boolean(user) || !client;

  if (!updates.length) showEmpty($('updates'), 'هنوز گزارشی ثبت نشده است.');
  else $('updates').replaceChildren(...updates.map((update) => {
    const row = make('article', '', 'entry');
    row.append(make('time', formatDate.format(new Date(update.created_at)), 'date muted'),
      make('h3', update.title), make('p', update.body));
    if (update.url) {
      const link = make('a', 'لینک گزارش ↗', 'external');
      externalLink(link, update.url);
      row.append(link);
    }
    return row;
  }));

  const allComments = new Map(comments.map((comment) => [comment.id, comment]));
  if (!comments.length) showEmpty($('comments'), 'هنوز نظری ثبت نشده است.');
  else $('comments').replaceChildren(...comments.map((comment) => {
    const row = make('article', '', 'entry');
    row.id = 'comment-' + comment.id;
    const meta = make('div', '', 'comment-meta');
    meta.append(make('strong', comment.author_name), make('time', formatDate.format(new Date(comment.created_at)), 'date muted'));
    row.append(meta);
    const replied = allComments.get(comment.parent_id);
    if (replied) {
      const target = make('a', 'در پاسخ به ' + replied.author_name, 'reply-to');
      target.href = '#comment-' + replied.id;
      row.append(target);
    }
    row.append(make('p', comment.body));
    if (user) {
      const reply = make('button', 'پاسخ', 'reply-link');
      reply.addEventListener('click', () => {
        parent = comment.id;
        $('comment-label').textContent = 'پاسخ به ' + comment.author_name;
        $('cancel-reply').hidden = false;
        $('comment-body').focus();
      });
      row.append(reply);
    }
    return row;
  }));
}

async function render() {
  const version = ++routeVersion;
  setMessage('alert', '');
  const id = new URL(location.href).searchParams.get('project');
  $('back').href = projectUrl();
  $('new-project').hidden = !member;
  $('sign-in').hidden = !client || Boolean(user);
  $('account-name').textContent = user ? name() : '';
  $('sign-out').hidden = !client || !user;
  if (id !== active?.id) {
    resetReply();
    $('comment-body').value = '';
  }
  const projects = await read('ai_projects', readFields);
  if (version !== routeVersion) return;
  active = projects.find((project) => project.id === id);
  $('board').hidden = Boolean(active);
  $('detail').hidden = !active;
  if (!active) {
    if (id) setMessage('alert', 'این پروژه پیدا نشد.');
    $('search').oninput = () => renderBoard(projects);
    renderBoard(projects);
    document.title = 'پروژه‌های هوش مصنوعی | آکادمی مفید';
    return;
  }
  const project = active;
  const [updates, comments] = await Promise.all([
    read('ai_updates', 'id,project_id,title,body,url,created_at', id),
    read('ai_comments', 'id,project_id,parent_id,body,author_name,created_at', id),
  ]);
  if (version !== routeVersion) return;
  document.title = project.title + ' | آکادمی مفید';
  renderDetail(project, updates, comments);
}

function showFailure() {
  setMessage('alert', 'ارتباط برقرار نشد. لطفاً دوباره تلاش کنید.');
}

function openEditor(kind) {
  mode = kind;
  $('editor-form').reset();
  setMessage('editor-error', '');
  $('editor-title').textContent = kind === 'project' ? 'ثبت پروژه' : 'ثبت گزارش پیشرفت';
  $('body-label').textContent = kind === 'project' ? 'توضیح پروژه' : 'متن گزارش';
  $('url-label').textContent = kind === 'project' ? 'لینک پروژه' : 'لینک گزارش (اختیاری)';
  $('entry-url').required = kind === 'project';
  $('editor').showModal();
}

$('new-project').addEventListener('click', () => openEditor('project'));
$('new-update').addEventListener('click', () => openEditor('update'));
$('close-editor').addEventListener('click', () => $('editor').close());
$('cancel-reply').addEventListener('click', resetReply);
$('project-header').setAttribute('aria-live', 'polite');

$('editor-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = event.submitter;
  const values = new FormData(event.currentTarget);
  const title = values.get('title').trim();
  const body = values.get('body').trim();
  const rawUrl = values.get('url').trim();
  const url = safeLink(rawUrl) || null;
  if (!title || !body || (rawUrl && !url)) {
    setMessage('editor-error', 'عنوان، توضیح و لینک را بررسی کنید.');
    return;
  }
  submit.disabled = true;
  try {
    if (mode === 'project') {
      const id = await publish('ai_projects', { title, description: body, url });
      location.assign(projectUrl(id));
    } else {
      await publish('ai_updates', { title, body, url, project_id: active.id });
      $('editor').close();
      await render();
    }
  } catch {
    if ($('editor').open) setMessage('editor-error', 'انتشار انجام نشد. دوباره تلاش کنید.');
    else showFailure();
  } finally {
    submit.disabled = false;
  }
});

$('comment-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const field = $('comment-body');
  const body = field.value.trim();
  if (!body) return;
  event.submitter.disabled = true;
  field.disabled = true;
  try {
    await publish('ai_comments', { project_id: active.id, parent_id: parent, body });
    field.value = '';
    resetReply();
    await render();
  } catch {
    showFailure();
  } finally {
    event.submitter.disabled = false;
    field.disabled = false;
  }
});

$('sign-in').addEventListener('click', async () => {
  if (!client) return;
  try {
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'github', options: { redirectTo: projectUrl(), skipBrowserRedirect: true },
    });
    if (error || !data.url) throw error || new Error('Missing sign-in URL');
    if (active) sessionStorage.setItem('mofid-ai-project-after-login', active.id);
    location.assign(data.url);
  } catch {
    setMessage('alert', 'ورود با گیت‌هاب انجام نشد.');
  }
});

$('sign-out').addEventListener('click', async () => {
  try {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
    location.replace(projectUrl(active?.id));
  } catch {
    showFailure();
  }
});

async function start() {
  if (connected) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm');
    client = createClient(configuration.url, configuration.publishableKey, {
      auth: { flowType: 'pkce', storageKey: 'mofid-ai-projects-auth' },
    });
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    user = data.session?.user;
    if (user) {
      const result = await client.from('ai_members').select('user_id').eq('user_id', user.id).maybeSingle();
      if (result.error) throw result.error;
      member = Boolean(result.data);
      const destination = sessionStorage.getItem('mofid-ai-project-after-login');
      if (destination) {
        sessionStorage.removeItem('mofid-ai-project-after-login');
        history.replaceState(null, '', projectUrl(destination));
      }
    }
  } else {
    seedDemo();
    user = demoUser;
    member = true;
    setMessage('mode', 'نسخهٔ آزمایشی · تغییرات فقط در همین مرورگر ذخیره می‌شوند.');
  }
  await render();
}

start().catch(showFailure);
