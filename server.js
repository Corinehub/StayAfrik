require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const mysql = require('mysql2/promise');

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'waka',
  dateStrings: true,          // les dates restent "2026-11-03" (pas de décalage horaire)
});

const COMMISSION_HOTE = 0.12;   // 12 % prélevés sur l'hôte (CDC)
const FRAIS_VOYAGEUR  = 0.05;   // 5 % de frais de service voyageur (CDC)

/* ---------- Utilitaires ---------- */
function parseAmenities(v) {
  if (!v) return [];
  try {
    const j = JSON.parse(v);
    return Array.isArray(j) ? j : [];
  } catch {
    return String(v).split(',').map((s) => s.trim()).filter(Boolean);
  }
}

const BASE_SELECT = `
  SELECT h.*,
         u.prenom AS host_prenom, u.nom AS host_nom, u.created_at AS host_since,
         (SELECT COUNT(*) FROM avis a
            JOIN reservation r ON r.id = a.reservation_id
           WHERE r.hebergement_id = h.id) AS nb_avis
  FROM hebergement h
  JOIN prestataire p ON p.id = h.prestataire_id
  JOIN \`user\` u ON u.id = p.user_id
`;

function toStay(r) {
  return {
    id: r.id,
    title: r.titre,
    description: r.description,
    address: r.lieu,
    district: r.quartier || r.ville,
    city: r.ville,
    price: Number(r.prix),
    type: r.type,
    capacity: r.capacite,
    amenities: parseAmenities(r.equipements),
    rules: r.regles,
    rating: Number(r.note_moyenne),
    photo: r.photo_url,
    hostId: r.prestataire_id,
    hostName: `${r.host_prenom} ${r.host_nom}`,
    hostSince: new Date(r.host_since).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
    reviewCount: Number(r.nb_avis),
  };
}

/* ---------- Test de connexion ---------- */
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, message: 'Connexion MySQL réussie' });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

/* ---------- Hébergements ---------- */
app.get('/api/stays', async (req, res) => {
  try {
    const [rows] = await pool.query(
      BASE_SELECT + " WHERE h.statut = 'actif' ORDER BY h.note_moyenne DESC, h.created_at DESC"
    );
    res.json(rows.map(toStay));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});


app.get('/api/stays/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(
      BASE_SELECT + " WHERE h.id = ? AND h.statut = 'actif'",
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Hébergement introuvable' });
    res.json(toStay(rows[0]));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

/* ---------- Créer une réservation ---------- */
app.post('/api/bookings', async (req, res) => {
  const {
    hebergement_id, check_in, check_out, guests = 1,
    nom, prenom, email, telephone, methode = 'mtn_momo',
  } = req.body;

  if (!hebergement_id || !check_in || !check_out || !nom || !prenom || !email || !telephone) {
    return res.status(400).json({ error: 'Tous les champs sont obligatoires' });
  }
  if (!['stripe', 'mtn_momo', 'orange_money'].includes(methode)) {
    return res.status(400).json({ error: 'Méthode de paiement invalide' });
  }

  const nights = Math.round((new Date(check_out) - new Date(check_in)) / 86400000);
  if (Number.isNaN(nights) || nights < 1) {
    return res.status(400).json({ error: "La date de départ doit être après la date d'arrivée" });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1) Le logement existe et est actif
    const [hs] = await conn.query(
      "SELECT id, prix, capacite FROM hebergement WHERE id = ? AND statut = 'actif' FOR UPDATE",
      [hebergement_id]
    );
    if (hs.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Hébergement introuvable' });
    }
    const h = hs[0];
    if (Number(guests) > h.capacite) {
      await conn.rollback();
      return res.status(400).json({ error: `Capacité maximale : ${h.capacite} personne(s)` });
    }

    // 2) Disponibilité : pas de chevauchement avec une réservation existante
    const [conflits] = await conn.query(
      `SELECT id FROM reservation
       WHERE hebergement_id = ?
         AND statut_reservations IN ('en_attente','confirmee')
         AND date_debut < ? AND date_fin > ?`,
      [hebergement_id, check_out, check_in]
    );
    if (conflits.length > 0) {
      await conn.rollback();
      return res.status(409).json({ error: 'Ce logement est déjà réservé sur ces dates' });
    }

    // 3) Utilisateur (créé s'il n'existe pas)
    const [us] = await conn.query(
      'SELECT id FROM `user` WHERE e_mail = ? OR n_tel = ? LIMIT 1',
      [email, telephone]
    );
    let userId;
    if (us.length) {
      userId = us[0].id;
    } else {
      const [r] = await conn.query(
        'INSERT INTO `user` (nom, prenom, e_mail, n_tel, mtp) VALUES (?,?,?,?,?)',
        [nom, prenom, email, telephone, crypto.randomBytes(16).toString('hex')]
      );
      userId = r.insertId;
    }

    // 4) Client (créé s'il n'existe pas)
    const [cs] = await conn.query('SELECT id FROM client WHERE user_id = ? LIMIT 1', [userId]);
    let clientId;
    if (cs.length) {
      clientId = cs[0].id;
    } else {
      const [r] = await conn.query('INSERT INTO client (user_id, mode_paiement) VALUES (?, ?)', [
        userId,
        methode === 'stripe' ? 'stripe' : methode,
      ]);
      clientId = r.insertId;
    }

    // 5) Calcul du prix
    const subtotal = nights * Number(h.prix);
    const serviceFee = Math.round(subtotal * FRAIS_VOYAGEUR);
    const total = subtotal + serviceFee;
    const montantHote = Math.round(subtotal * (1 - COMMISSION_HOTE));
    const typeResa = nights >= 30 ? 'longue_duree' : 'courte_duree';

    // 6) Réservation
    const [resa] = await conn.query(
      `INSERT INTO reservation
       (client_id, hebergement_id, date_debut, date_fin, nbre_personnes, type, prix_total)
       VALUES (?,?,?,?,?,?,?)`,
      [clientId, hebergement_id, check_in, check_out, Number(guests), typeResa, total]
    );

    // 7) Paiement en attente
    await conn.query(
      `INSERT INTO paiement (reservation_id, date, heure, methode, devise, statut_paiement, montant_hote)
       VALUES (?, CURDATE(), CURTIME(), ?, 'XAF', 'en_attente', ?)`,
      [resa.insertId, methode, montantHote]
    );

    await conn.query('UPDATE client SET nbre_reservation = nbre_reservation + 1 WHERE id = ?', [clientId]);

    await conn.commit();
    res.status(201).json({
      id: resa.insertId,
      nights,
      subtotal,
      service_fee: serviceFee,
      total,
      status: 'en_attente',
    });
  } catch (e) {
    await conn.rollback();
    console.error(e);
    res.status(500).json({ error: e.message });
  } finally {
    conn.release();
  }
});

/* ---------- Lire une réservation ---------- */
app.get('/api/bookings/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.id, r.date_debut, r.date_fin, r.nbre_personnes, r.type, r.prix_total,
              r.statut_reservations, h.titre, h.quartier, h.ville, h.photo_url,
              p.methode, p.statut_paiement
       FROM reservation r
       JOIN hebergement h ON h.id = r.hebergement_id
       LEFT JOIN paiement p ON p.reservation_id = r.id
       WHERE r.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Réservation introuvable' });
    const r = rows[0];
    res.json({
      id: r.id,
      title: r.titre,
      district: r.quartier || r.ville,
      photo: r.photo_url,
      check_in: r.date_debut,
      check_out: r.date_fin,
      guests: r.nbre_personnes,
      total: Number(r.prix_total),
      status: r.statut_reservations,
      payment_method: r.methode,
      payment_status: r.statut_paiement,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

/* ---------- Paiement SIMULÉ (démo) ---------- */
// En production : Stripe / MTN MoMo / Orange Money + webhooks (voir CDC §7)
app.post('/api/bookings/:id/pay', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r1] = await conn.query(
      "UPDATE paiement SET statut_paiement = 'reussi' WHERE reservation_id = ? AND statut_paiement = 'en_attente'",
      [req.params.id]
    );
    if (r1.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Aucun paiement en attente pour cette réservation' });
    }
    await conn.query(
      "UPDATE reservation SET statut_reservations = 'confirmee' WHERE id = ?",
      [req.params.id]
    );
    await conn.commit();
    res.json({ id: Number(req.params.id), status: 'confirmee', payment_status: 'reussi' });
  } catch (e) {
    await conn.rollback();
    console.error(e);
    res.status(500).json({ error: e.message });
  } finally {
    conn.release();
  }
});

app.listen(process.env.PORT || 3001, () =>
  console.log(`API WAKA sur http://localhost:${process.env.PORT || 3001}`)
);