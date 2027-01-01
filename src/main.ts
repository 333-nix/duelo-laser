import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { Game } from './game/game';
import { RoomSession } from './game/roomSession';
import { inviteUrl, parseInvite, ROOM_CODE } from './core/invite';
import { LESSON_STEPS } from './core/tutorial';
import { supabaseRooms } from './net/supabaseRoom';
import { localRooms } from './net/localRoom';
import { isInstalled } from './platform/device';
import { sfx, unlockAudio } from './platform/sfx';
import { banner } from './ui/banner';
import { $, showScreen } from './ui/dom';
import { showQr } from './ui/qr';
import { wireSkinPicker } from './ui/skinPicker';
import { Settings, wireMute, wireSettingsPanel } from './ui/settings';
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

wireMute(settings, () => {
  game.applySettings();
  if (!settings.mute) { unlockAudio(); sfx.reload(); } // still inside the tap; the sound confirms it's back
});

wireSkinPicker(settings, () => game.applySettings());

/** Messages before the game: the menu, the invitation and the lobby each have a line for them. */
const say = (t: string) => { for (const id of ['menuMsg', 'inviteMsg', 'arenaMsg']) $(id).textContent = t; };
const cameraText: Record<CameraError, string> = {
  'not-found': 'No encontré una cámara en este dispositivo.',
  denied: 'No pude usar la cámara. Revisá el permiso de cámara para esta página y tocá de nuevo.'
};
/** Where "Salir" leads: guests go back to their one-button screen, never to the lobby. */
const screenBack = () => showScreen(!game.session ? 'menu' : game.session.host ? 'lobby' : 'invite');
async function play(kind: 'practice' | 'duelpractice' | 'arena', camera?: Promise<CameraError | null>): Promise<void> {
  say('');
  const err = await game.enter(kind, camera);
  if (err) { screenBack(); say(cameraText[err]); return; }
  if (kind === 'arena') game.session?.room.update({ mode: 'arena', g: null, rdy: null, duel: null, res: null });
  game.peersChanged();
}

// ---- menu
$('bPractice').addEventListener('click', () => void play('practice'));
$('bDuelPractice').addEventListener('click', () => void play('duelpractice'));
$('bCreate').addEventListener('click', () => void openRoom(null));
$('bJoin').addEventListener('click', () => {
  const c = $<HTMLInputElement>('code').value.trim().toLowerCase();
  if (!ROOM_CODE.test(c)) { say('El código tiene 4 letras o números.'); return; }
  void enterAsGuest(c);
});
if (isInstalled()) $('installHint').hidden = true;

// ---- invitation (link or QR): one button from the link to the arena
const invite = parseInvite(location.search);
const challenge = (from: string) => { $('inviteTitle').textContent = from ? `${from} te desafía` : 'Te desafían a un duelo'; };
if (invite) { challenge(invite.from); showScreen('invite'); }
$('bAccept').addEventListener('click', () => void enterAsGuest(game.session?.code ?? invite?.code ?? ''));
$('bInviteMenu').addEventListener('click', () => void leaveRoom());

async function enterAsGuest(code: string): Promise<void> {
  const camera = game.prepare(); // permissions only work inside the tap, so before connecting
  const buttons = [$<HTMLButtonElement>('bAccept'), $<HTMLButtonElement>('bJoin')];
  for (const b of buttons) b.disabled = true;
  try {
    if (!game.session && !(await openRoom(code))) { await camera; game.exit(); return; }
    if (game.session?.opp()) challenge(game.session.oppName());
    await play('arena', camera);
  } finally { for (const b of buttons) b.disabled = false; }
}

// ---- room
/** Creates a room (code = null) or joins one. Says what went wrong and returns false when it can't. */
async function openRoom(code: string | null): Promise<boolean> {
  say('Conectando…');
  const rooms = new URLSearchParams(location.search).get('red') === 'local' ? localRooms : supabaseRooms;
  let s: RoomSession;
  try {
    const room = code ? await rooms.join(code) : await rooms.create();
    if (!room) { say(invite ? 'Esa sala ya no existe. Pedí un link nuevo.' : 'No encontré esa sala. Revisá el código o pedí uno nuevo.'); return false; }
    s = new RoomSession(room, !code, () => { game.peersChanged(); renderLobby(); diag(); });
    await s.join(nick() || (code ? 'Invitado' : 'Jugador'), settings.table, settings.teach);
  } catch (e) {
    console.error(e);
    say(/full/.test(String(e)) ? 'Esa sala está llena.' : 'No pude conectar con la sala. Revisá la conexión y probá de nuevo.');
    return false;
  }
  game.session = s; game.ctx.session = s;
  say('');
  if (s.host) {
    $('lobbyCode').textContent = s.code.toUpperCase();
    $('shareMsg').textContent = '';
    showQr($('qr'), roomLink(s));
    showScreen('lobby');
    renderLobby();
  }
  return true;
}
async function leaveRoom(): Promise<void> {
  const s = game.session;
  game.session = null; game.ctx.session = null;
  say('');
  // drop the invitation from the address, so reloading opens the menu
  const url = new URL(location.href);
  for (const k of ['sala', 'de']) url.searchParams.delete(k);
  history.replaceState(null, '', url);
  showScreen('menu');
  await s?.leave().catch(() => undefined);
}
const roomLink = (s: RoomSession) => inviteUrl(location.href, { code: s.code, from: nick() });

const teach = $<HTMLInputElement>('teach');
teach.checked = settings.teach;
teach.addEventListener('change', () => { settings.teach = teach.checked; settings.save(); game.session?.room.update({ teach: teach.checked }); });

function renderLobby(): void {
  const s = game.session;
  if (!s?.host) return;
  const rows = s.room.peers().map(({ state }) => {
    const d = document.createElement('div'), name = typeof state.n === 'string' && state.n ? state.n.slice(0, 16) : 'Jugador';
    d.textContent = name + (state.tut ? ` · aprendiendo, paso ${state.tut} de ${LESSON_STEPS}` : state.mode && state.mode !== 'lobby' ? ' · en la arena' : ' · entrando');
    return d;
  });
  const opp = s.opp()?.state;
  $('lobbyPeople').replaceChildren(...(rows.length ? rows : ['Todavía no entró nadie.']));
  $('arenaNote').textContent = !opp ? 'Podés entrar ahora y esperar adentro.' : `¡${s.oppName()} ya está! Entrá y elegí Vidas o Duelo.`;
}
$('bArena').addEventListener('click', () => void play('arena'));
$('bLeave').addEventListener('click', () => void leaveRoom());
$('bShareRoom').addEventListener('click', () => {
  const s = game.session;
  if (!s) return;
  const url = roomLink(s), who = nick();
  const data = { title: 'Duelo láser', text: `${who ? `${who} te desafía` : 'Te desafío'} a un duelo láser. Tocá para entrar:`, url };
  if (navigator.share) void navigator.share(data).catch(() => undefined);
  else void navigator.clipboard?.writeText(url).then(() => { $('shareMsg').textContent = 'Link copiado.'; }).catch(() => { $('shareMsg').textContent = url; });
});

// ---- game controls
$('fire').addEventListener('pointerdown', e => { e.preventDefault(); game.fire(); });
$('bReload').addEventListener('click', () => game.reload());
$('bSkip').addEventListener('click', () => game.endTutorial());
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
