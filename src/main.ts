import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { Game } from './game/game';
import { RoomSession } from './game/roomSession';
import { ROOM_CODE } from './net/room';
import { supabaseRooms } from './net/supabaseRoom';
import { localRooms } from './net/localRoom';
import { isInstalled } from './platform/device';
import { banner } from './ui/banner';
import { $, showScreen } from './ui/dom';
import { Settings, wireSettingsPanel } from './ui/settings';
import type { CameraError } from './platform/camera';
import { APP } from './config';

registerSW({ immediate: true });
$('buildTag').textContent = `Versión ${APP.version} · ${APP.env}`;

const settings = new Settings();
const nickInput = $<HTMLInputElement>('nick');
try { nickInput.value = localStorage.getItem('dl-nick') ?? ''; } catch { /* ignore */ }
const nick = () => nickInput.value.trim().slice(0, 16);
nickInput.addEventListener('input', () => { try { localStorage.setItem('dl-nick', nick()); } catch { /* ignore */ } });

const diag = () => {
  const v = game.camera.video, parts: string[] = [];
  if (v.videoWidth) parts.push(`${v.videoWidth}×${v.videoHeight}`);
  parts.push(game.detector.ready ? `${game.detector.delegate} ${game.detectRate}/s` : 'sin detector');
  parts.push(game.motion.available ? 'sensor sí' : 'sensor no');
  if (game.session && !game.session.host) parts.push(game.session.clock.synced ? `reloj ±${Math.round(game.session.clock.bestRtt / 2)} ms` : 'reloj sin sincronizar');
  parts.push(`v${APP.version} ${APP.env}`);
  $('diag').textContent = parts.join(' · ');
};
const game = new Game(settings, diag);
if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) Object.assign(window, { __game: game });

const panel = wireSettingsPanel(settings, {
  onEco: () => { if (game.camera.on) void game.camera.restart(settings.eco).then(diag); },
  onZones: () => game.applySettings(),
  onTable: t => game.session?.host && game.session.room.update({ dp: t }),
  current: () => ({ table: game.ctx.table(), locked: !!game.session && !game.session.host })
});

const menuMsg = (t: string) => { $('menuMsg').textContent = t; };
const cameraText: Record<CameraError, string> = {
  'not-found': 'No encontré una cámara en este dispositivo.',
  denied: 'No pude usar la cámara. Revisá el permiso de cámara para esta página y tocá de nuevo.'
};
const screenBack = () => showScreen(game.session ? 'lobby' : 'menu');
async function play(kind: 'practice' | 'duelpractice' | 'arena'): Promise<void> {
  menuMsg('');
  const err = await game.enter(kind);
  if (err) { screenBack(); menuMsg(cameraText[err]); $('arenaNote').textContent = cameraText[err]; return; }
  if (kind === 'arena') game.session?.room.update({ mode: 'arena', g: null, rdy: null, duel: null, res: null });
  game.peersChanged();
}

// ---- menu
$('bPractice').addEventListener('click', () => void play('practice'));
$('bDuelPractice').addEventListener('click', () => void play('duelpractice'));
$('bCreate').addEventListener('click', () => void joinRoom(null, true));
$('bJoin').addEventListener('click', () => {
  const c = $<HTMLInputElement>('code').value.trim().toLowerCase();
  if (!ROOM_CODE.test(c)) { menuMsg('El código tiene 4 letras o números.'); return; }
  void joinRoom(c, false);
});
if (isInstalled()) $('installHint').hidden = true;
const fromLink = new URLSearchParams(location.search).get('sala')?.toLowerCase();
if (fromLink && ROOM_CODE.test(fromLink)) $<HTMLInputElement>('code').value = fromLink.toUpperCase();

// ---- room
async function joinRoom(code: string | null, host: boolean): Promise<void> {
  menuMsg('Conectando…');
  const rooms = new URLSearchParams(location.search).get('red') === 'local' ? localRooms : supabaseRooms;
  let s: RoomSession;
  try {
    const room = code ? await rooms.join(code) : await rooms.create();
    if (!room) { menuMsg('No encontré esa sala. Revisá el código o pedí uno nuevo.'); return; }
    s = new RoomSession(room, host, () => { game.peersChanged(); renderLobby(); diag(); });
    await s.join(nick(), settings.table);
  } catch (e) {
    console.error(e);
    menuMsg(/full/.test(String(e)) ? 'Esa sala está llena.' : 'No pude conectar con la sala. Revisá la conexión y probá de nuevo.');
    return;
  }
  game.session = s; game.ctx.session = s;
  menuMsg('');
  $('lobbyCode').textContent = s.code.toUpperCase();
  $('shareMsg').textContent = '';
  showScreen('lobby');
  renderLobby();
}
function renderLobby(): void {
  const s = game.session;
  if (!s) return;
  const list = $('lobbyPeople');
  const me = document.createElement('div');
  me.textContent = `${nick() || 'Jugador'} (vos)${s.host ? ' · creó la sala' : ''}`;
  const rows = [me, ...s.room.peers().map(p => {
    const d = document.createElement('div');
    d.textContent = (typeof p.state.n === 'string' && p.state.n ? p.state.n.slice(0, 16) : 'Jugador') + (p.state.host ? ' · creó la sala' : '') + (p.state.mode && p.state.mode !== 'lobby' ? ' · en la arena' : '');
    return d;
  })];
  list.replaceChildren(...rows);
  $('sync').textContent = s.host ? '' : s.clock.synced ? `Relojes sincronizados (ida y vuelta ${Math.round(s.clock.bestRtt)} ms)` : 'Sincronizando relojes…';
}
$('bArena').addEventListener('click', () => void play('arena'));
$('bLeave').addEventListener('click', async () => {
  const s = game.session;
  game.session = null; game.ctx.session = null;
  await s?.leave().catch(() => undefined);
  showScreen('menu');
});
$('bShareRoom').addEventListener('click', () => {
  const s = game.session;
  if (!s) return;
  const url = new URL(location.href);
  url.search = `?sala=${s.code}`;
  const data = { title: 'Duelo láser', text: `Sumate a mi sala de Duelo láser: ${s.code.toUpperCase()}`, url: url.href };
  if (navigator.share) void navigator.share(data).catch(() => undefined);
  else void navigator.clipboard?.writeText(url.href).then(() => { $('shareMsg').textContent = 'Link copiado.'; }).catch(() => { $('shareMsg').textContent = url.href; });
});

// ---- game controls
$('fire').addEventListener('pointerdown', e => { e.preventDefault(); game.fire(); });
$('bReload').addEventListener('click', () => game.reload());
$('bAgain').addEventListener('click', () => game.again());
$('bPvp').addEventListener('click', () => game.hostStart('pvp'));
$('bDuel').addEventListener('click', () => game.hostStart('duel'));
$('bExit').addEventListener('click', () => {
  panel.close();
  game.exit();
  banner('');
  screenBack();
  renderLobby();
});
