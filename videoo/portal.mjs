import {request} from './client.mjs?v=20261124-lean-1';
import {accessFor,accessToken,showAccessMessage,signInForCurrentPage,signOut} from '/academy-assets/central-session.mjs';

const root=document.getElementById('videoApp');
const coming=document.getElementById('academyHome');
let app;

function leaveView(){
  app?.destroy();
  app=undefined;
}
function closed(){
  leaveView();
  root.hidden=true;
  if(coming) coming.hidden=false;
}
async function openLibrary(initialSession) {
  leaveView();
  root.hidden = false;
  if(coming) coming.hidden = true;
  root.setAttribute('aria-busy', 'true');
  root.innerHTML = '<div class="initial-loader" role="status"><span class="spinner" aria-hidden="true"></span><p>در حال آماده‌سازی ویدیوها…</p></div>';

  const {username,manager} = initialSession;
  const api = async (action, data, options) => {
    try {
      const token=await accessToken();
      if(!token){signInForCurrentPage();throw Object.assign(new Error('اعتبار ورود پایان یافته است.'),{status:401});}
      return await request(action,data,(manager?'academy-admin:':'academy:')+token,options);
    } catch (e) {
      if (e.status === 401) {
        signInForCurrentPage();
      } else if (e.code === 'FORBIDDEN' && action === 'bootstrap') {
        showAccessMessage(root);
      } else if (e.code === 'NOT_RELEASED') {
        closed();
      }
      throw e;
    }
  };

  try {
    const [{VideoApp}, catalogue] = await Promise.all([
      manager ? import('./admin-board.mjs?v=20261228-1') : import('./app.mjs?v=compact-1227'),
      api('bootstrap', {}, {timeout: 15000}),
      window.AcademyWorkspaceStyle?.loadStyles(),
    ]);
    app = new VideoApp({
      root, api, username, studentMode: !manager,
      onLogout() { void signOut(); },
    });
    await app.load(catalogue);
    window.AcademyWorkspaceStyle?.decorateWorkspace();
  } catch (e) {
    if (e.status !== 401 && e.code !== 'NOT_RELEASED') {
      if(e.code!=='FORBIDDEN')showAccessMessage(root,e.message || 'ویدیوها بارگیری نشدند. دوباره تلاش کنید.');
    }
  } finally {
    root.setAttribute('aria-busy', 'false');
  }
}


async function initPortal(){
  try{
    const access=await accessFor('videos');
    if(!access)return signInForCurrentPage();
    const manager=location.pathname.endsWith('/admin.html');
    if(!access.rights.includes('view') || (manager&&!access.owner&&!access.rights.some(right=>right!=='view')))return showAccessMessage(root);
    await openLibrary({username:access.username,manager});
  }catch{
    showAccessMessage(root,'بررسی ورود آکادمی ممکن نشد. صفحه را دوباره بارگذاری کنید.');
  }
}
void initPortal();
