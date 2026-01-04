# 🐛 Guide de Débogage des Taxes

## Problème Identifié

Les taxes ne s'affichent pas dans le modal de nouvelle réservation (Step 3).

---

## 🔍 Cause Probable

Le hook `useTaxCalculation` charge les taxes de manière asynchrone, mais le calcul des prix se fait **avant** que les taxes ne soient chargées.

---

## ✅ Corrections Appliquées

### 1. Ajout de Logs de Débogage

**Dans `useTaxCalculation.js`**:
- ✅ Log lors du fetch des taxes
- ✅ Log du résultat du fetch
- ✅ Log à chaque appel de `calculateTaxes`
- ✅ Log de la raison si aucune taxe n'est appliquée

**Dans `ReservationForm.js`**:
- ✅ Log lors du recalcul des prix
- ✅ Affichage du nombre de taxes chargées

### 2. Correction des Dépendances

**Avant**:
```javascript
const { calculateTaxes } = useTaxCalculation();

const priceCalculation = useMemo(() => {
  // ...
  return calculateTaxes(totalRoomRate, nights, 0);
}, [state.roomType, nights, state.rooms, getRoomPrice, calculateTaxes]);
```

**Après**:
```javascript
const { calculateTaxes, taxes, loading: taxesLoading } = useTaxCalculation();

const priceCalculation = useMemo(() => {
  // ...
  return calculateTaxes(totalRoomRate, nights, 0);
}, [state.roomType, nights, state.rooms, getRoomPrice, calculateTaxes, taxes, taxesLoading]);
```

**Changement**: Ajout de `taxes` et `taxesLoading` dans les dépendances du `useMemo` pour forcer le recalcul quand les taxes sont chargées.

---

## 🧪 Comment Tester

### 1. Ouvrir la Console du Navigateur
- Appuyez sur `F12` ou `Cmd+Option+I` (Mac)
- Allez dans l'onglet "Console"

### 2. Créer une Nouvelle Réservation
1. Cliquez sur "+ Nouvelle Réservation"
2. Remplissez les informations (Steps 1 et 2)
3. Allez au Step 3 (Confirmation)

### 3. Vérifier les Logs

Vous devriez voir dans la console:

```
🔄 Fetching taxes from: http://localhost:8080/api/public/taxes
✅ Taxes loaded: [{id: 1, name: "VAT", ...}, {id: 2, name: "City Tax", ...}]
💰 calculateTaxes called: {roomRate: 25000, nights: 1, extraCharges: 0, taxesCount: 2}
🔢 Recalculating prices: {pricePerNight: 25000, totalRoomRate: 25000, nights: 1, taxesLoaded: true, taxCount: 2}
```

### 4. Vérifier l'Affichage

Le résumé des prix devrait maintenant afficher:
```
Tarif chambre (25,000 × 1 nuits × 1)     25,000 FCFA
─────────────────────────────────────────────────
City Tax (5%)                             1,250 FCFA
VAT (18%)                                 4,725 FCFA
Total Taxes                               5,975 FCFA
─────────────────────────────────────────────────
Montant Total                            30,975 FCFA
```

---

## 🔴 Si les Taxes ne S'affichent Toujours Pas

### Scénario 1: Erreur de Fetch
**Log**: `❌ Error fetching taxes: ...`

**Solutions**:
1. Vérifier que le backend est démarré
2. Vérifier l'URL de l'API: `http://localhost:8080`
3. Vérifier que l'endpoint `/api/public/taxes` fonctionne:
   ```bash
   curl http://localhost:8080/api/public/taxes
   ```

### Scénario 2: Taxes Chargées mais Pas Appliquées
**Log**: `⚠️ No taxes applied: {reason: "no taxes loaded"}`

**Solutions**:
1. Vérifier que les taxes sont activées dans Paramètres → Taxes
2. Vérifier le log `✅ Taxes loaded` pour voir si les taxes ont `isEnabled: true`

### Scénario 3: Calcul Appelé Trop Tôt
**Log**: `💰 calculateTaxes called: {taxesCount: 0}`

**Solution**:
- Le problème est que `calculateTaxes` est appelé avant que les taxes ne soient chargées
- La correction appliquée devrait résoudre ce problème
- Si ça persiste, vérifier que `taxes` et `taxesLoading` sont bien dans les dépendances du `useMemo`

---

## 📊 Vérification Backend

### Vérifier que les Taxes Existent
```bash
curl http://localhost:8080/api/public/taxes | python3 -m json.tool
```

**Résultat Attendu**:
```json
[
  {
    "id": 1,
    "name": "VAT",
    "taxType": "PERCENTAGE",
    "rate": 18.0,
    "isEnabled": true,
    "appliesTo": "SUBTOTAL"
  },
  {
    "id": 2,
    "name": "City Tax",
    "taxType": "PERCENTAGE",
    "rate": 5.0,
    "isEnabled": true,
    "appliesTo": "ROOM_RATE"
  }
]
```

### Activer les Taxes si Nécessaire
1. Login en tant qu'admin
2. Aller dans Paramètres → Taxes
3. Activer VAT et City Tax avec le toggle

---

## 🎯 Exemple de Calcul Attendu

### Données:
- Chambre: DELUXE SINGLE (25,000 FCFA/nuit)
- Nuits: 1
- Chambres: 1

### Calcul:
```
1. Tarif de base:
   25,000 × 1 = 25,000 FCFA

2. City Tax (5% sur ROOM_RATE):
   25,000 × 5% = 1,250 FCFA

3. VAT (18% sur SUBTOTAL):
   (25,000 + 1,250) × 18% = 4,725 FCFA

4. Total Taxes:
   1,250 + 4,725 = 5,975 FCFA

5. Grand Total:
   25,000 + 5,975 = 30,975 FCFA
```

---

## 🔧 Prochaines Étapes

1. **Tester avec les logs** - Ouvrir la console et créer une réservation
2. **Vérifier les logs** - Identifier où le problème se situe
3. **Partager les logs** - Si le problème persiste, partager les logs de la console

---

**Date**: 29 octobre 2025  
**Statut**: Corrections appliquées, en attente de test  
**Fichiers Modifiés**:
- `useTaxCalculation.js` - Ajout de logs
- `ReservationForm.js` - Correction des dépendances
