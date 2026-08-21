const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const RESPONSABLE_KEY = process.env.RESPONSABLE_KEY || 'admin123';
const DATA_FILE = path.join(__dirname, 'data', 'tickets.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Persistance simple sur fichier JSON ---
function loadData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    return { counter: 0, tickets: [] };
  }
}
function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

const STOPWORDS = new Set(['le','la','les','de','des','du','un','une','et','a','au','aux','en','pour','sur','dans','avec','est','sont','ce','cette','ces','il','elle','que','qui','pas','plus','ne','se','son','sa','ses','par','ou','y','il y a','faut','faudrait']);
function meaningfulWords(text) {
  return (text || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // enlever les accents
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOPWORDS.has(w));
}

function findSimilarOpenTicket(data, description, excludeSessionId) {
  const words = meaningfulWords(description);
  if (!words.length) return null;
  for (const t of data.tickets) {
    if (t.status === 'deja_fait' || t.status === 'annulee') continue;
    if (t.sessionId === excludeSessionId) continue;
    const otherWords = meaningfulWords(t.description);
    const overlap = words.filter(w => otherWords.includes(w));
    if (overlap.length >= 2) return t;
  }
  return null;
}

function statusLabel(s) {
  return s === 'nouveau' ? 'Nouveau' : s === 'en_cours' ? 'En cours' : s === 'annulee' ? 'Annulée' : 'Déjà fait';
}

// --- API ---

// Liste toutes les demandes (utilisé par la vue responsable et la recherche par n°)
app.get('/api/tickets', (req, res) => {
  const data = loadData();
  res.json(data.tickets);
});

// Signaler un nouveau travail
app.post('/api/tickets', (req, res) => {
  const { description, tools, sessionId, force } = req.body;
  if (!description || !sessionId) {
    return res.status(400).json({ error: 'Champs manquants' });
  }
  const data = loadData();

  if (!force) {
    const duplicate = findSimilarOpenTicket(data, description, sessionId);
    if (duplicate) {
      return res.status(409).json({ error: 'duplicate', ticket: duplicate });
    }
  }

  data.counter += 1;
  const now = Date.now();
  const ticket = {
    id: 'T-' + String(data.counter).padStart(3, '0'),
    description,
    tools: tools || 'Non précisé',
    status: 'nouveau',
    sessionId,
    createdAt: now,
    updatedAt: now,
    history: [{ status: 'nouveau', at: now, label: 'Demande signalée' }]
  };
  data.tickets.unshift(ticket);
  saveData(data);
  res.status(201).json(ticket);
});

// Changer le statut d'une demande
// - "en_cours" : réservé au responsable (clé requise)
// - "annulee" / "deja_fait" : autorisé au prestataire d'origine (sessionId) OU au responsable (clé)
app.post('/api/tickets/:id/status', (req, res) => {
  const { status, sessionId, key } = req.body;
  const data = loadData();
  const ticket = data.tickets.find(t => t.id === req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Demande introuvable' });

  const isResponsable = key && key === RESPONSABLE_KEY;

  if (status === 'en_cours' && !isResponsable) {
    return res.status(403).json({ error: "Seul le responsable peut passer une demande en cours" });
  }
  if ((status === 'annulee' || status === 'deja_fait') && !isResponsable && sessionId !== ticket.sessionId) {
    return res.status(403).json({ error: "Vous ne pouvez modifier que vos propres demandes" });
  }
  if (status === 'annulee' && (ticket.status === 'deja_fait')) {
    return res.status(400).json({ error: 'Cette demande est déjà terminée' });
  }

  ticket.status = status;
  ticket.updatedAt = Date.now();
  ticket.history.push({
    status,
    at: ticket.updatedAt,
    label: status === 'annulee'
      ? (isResponsable ? 'Demande annulée par le responsable' : 'Demande annulée par le prestataire')
      : 'Statut changé : ' + statusLabel(status)
  });
  saveData(data);
  res.json(ticket);
});

// Vérifie une clé responsable (utilisé à la connexion de la page responsable)
app.post('/api/check-key', (req, res) => {
  res.json({ valid: req.body.key === RESPONSABLE_KEY });
});

app.listen(PORT, () => {
  console.log(`Plateforme permis de travail lancée sur le port ${PORT}`);
  console.log(`Clé responsable actuelle : ${RESPONSABLE_KEY} (changez-la via la variable d'environnement RESPONSABLE_KEY)`);
});
