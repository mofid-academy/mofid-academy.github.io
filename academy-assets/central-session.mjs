import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm'
const client=createClient('https://siwmzffadbbhcyyppwzn.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNpd216ZmZhZGJiaGN5eXBwd3puIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIyMjMyODEsImV4cCI6MjEwNzc5OTI4MX0.zSJxSmP9OS52YYgVUPuwPkwWZEsZl7_aHojUBEh5HKo',{auth:{storageKey:'academy-central-v1'}})
export const accountUrl = '/?account=1';
const sections = {
  studio: ['/learning-studio/academy/', '/learning-studio/academy/admin.html'],
  videos: ['/videoo/', '/videoo/admin.html'],
};
export function safeDestination(path) {
  return Object.values(sections).flat().includes(path) ? path : '/home/';
}
export async function accessToken() {
  const {data,error} = await client.auth.getSession();
  if(error) throw error;
  return data.session?.access_token || '';
}
export async function accessFor(section) {
  if(!await accessToken()) return null;
  const {data,error} = await client.rpc('academy_module_access',{section});
  if(error) throw error;
  return data;
}
export function signInForCurrentPage() {
  const next=safeDestination(location.pathname);
  location.replace('/?next='+encodeURIComponent(next));
}
export async function signOut() {
  await client.auth.signOut({scope:'local'});
  location.replace('/');
}
export const accessDeniedText = 'همکار گرامی، در حال حاضر دسترسی به این بخش برای شما فعال نیست. در صورت نیاز با مدیر سامانه در ارتباط باشید.';
export function showAccessMessage(root,message=accessDeniedText) {
  const card=document.createElement('section');
  card.className='academy-access-message';
  card.style.cssText='max-width:540px;margin:48px auto;padding:24px;border-radius:20px;background:var(--academy-surface,transparent);text-align:center';
  card.setAttribute('role','status');
  const text=document.createElement('p');
  text.textContent=message;
  const link=document.createElement('a');
  link.href='/home/';
  link.textContent='بازگشت به خانه';
  card.append(text,link);
  root.replaceChildren(card);
}