/* ============================================================
   app.js — Logique principale de l’application
   ============================================================ */

let editingId = null;

/* ------------------------------------------------------------
   Charger la liste au démarrage
------------------------------------------------------------ */
document.addEventListener("DOMContentLoaded", () => {
  loadWines();
});

/* ------------------------------------------------------------
   Charger et afficher la liste des vins
------------------------------------------------------------ */
async function loadWines() {
  const wines = await dbGetAllWines();
  const list = document.getElementById("wineList");

  if (!wines.length) {
    list.innerHTML = `
      <div class="card">
        Aucune bouteille pour l’instant. Ajoute ta première 🍷
      </div>
    `;
    return;
  }

  // Trier par millésime (du plus récent au plus ancien)
  wines.sort((a, b) => (b.identity.vintage || 0) - (a.identity.vintage || 0));

  list.innerHTML = wines
    .map(
      w => `
      <div class="card">
        <h3>${w.identity.cuvee} (${w.identity.vintage})</h3>
        <p>${w.identity.producer}</p>

        <div style="margin-top:0.4rem;">
          <span class="pill">${w.identity.color}</span>
          <span class="pill">${w.identity.region}</span>
        </div>

        <div style="margin-top:0.6rem;">
          <span class="link" onclick="showDetail('${w.id}')">Voir détail</span>
          &nbsp;•&nbsp;
          <span class="link" onclick="editWine('${w.id}')">Modifier</span>
          &nbsp;•&nbsp;
          <span class="link" onclick="deleteWine('${w.id}')">Supprimer</span>
        </div>
      </div>
    `
    )
    .join("");
}

/* ------------------------------------------------------------
   SUPPRESSION
------------------------------------------------------------ */
async function deleteWine(id) {
  if (!confirm("Supprimer cette bouteille ?")) return;

  await dbDeleteWine(id);
  loadWines();
  openScreen("listView");
}

/* ------------------------------------------------------------
   FORMULAIRE (création + édition)
------------------------------------------------------------ */
function renderForm(wine = null) {
  const f = document.getElementById("formView");

  f.innerHTML = `
    <h2>${wine ? "Modifier" : "Ajouter"} une bouteille</h2>

    <div class="card">
      <label>Nom / Cuvée
        <input id="cuvee" value="${wine?.identity.cuvee || ""}">
      </label>

      <label>Producteur
        <input id="producer" value="${wine?.identity.producer || ""}">
      </label>

      <label>Appellation
        <input id="appellation" value="${wine?.identity.appellation || ""}">
      </label>

      <label>Millésime
        <input id="vintage" type="number" value="${wine?.identity.vintage || ""}">
      </label>

      <label>Degré alcool (%)
        <input id="alcohol" type="number" step="0.1" value="${wine?.identity.alcohol || ""}">
      </label>

      <label>Région
        <input id="region" value="${wine?.identity.region || ""}">
      </label>

      <label>Pays
        <input id="country" value="${wine?.identity.country || ""}">
      </label>

      <label>Couleur
        <select id="color">
          <option value="ROUGE">Rouge</option>
          <option value="BLANC">Blanc</option>
          <option value="ROSE">Rosé</option>
        </select>
      </label>

      <label>Cépage dominant
        <input id="grapes" value="${wine?.identity.grapes?.join(", ") || ""}">
      </label>
    </div>

    <div class="card">
      <label>Description
        <textarea id="desc">${wine?.tastingProfile.description || ""}</textarea>
      </label>

      <label>Arômes
        <input id="aromas" value="${wine?.tastingProfile.aromas?.join(", ") || ""}">
      </label>
    </div>

    <div class="card">
      <label>À boire de
        <input id="drinkFrom" type="date" value="${wine?.aging.drinkFrom || ""}">
      </label>

      <label>À boire jusqu’à
        <input id="drinkTo" type="date" value="${wine?.aging.drinkTo || ""}">
      </label>
    </div>

    <div class="card">
      <label>Accords mets-vins
        <input id="food" value="${wine?.foodPairings?.join(", ") || ""}">
      </label>
    </div>

    <div class="card">
      <label>Date d’achat
        <input id="pDate" type="date" value="${wine?.purchase.date || ""}">
      </label>

      <label>Prix (€)
        <input id="pPrice" type="number" step="0.01" value="${wine?.purchase.price || ""}">
      </label>

      <label>Quantité
        <input id="qty" type="number" value="${wine?.purchase.quantity || 1}">
      </label>

      <label>Note perso /5
        <input id="uScore" type="number" step="0.5" value="${wine?.ratings.userScore || ""}">
      </label>
    </div>

    <button class="btn" onclick="saveWine()">Enregistrer</button>
    <button class="btn secondary" onclick="openScreen('listView')">Annuler</button>
  `;

  if (wine) {
    document.getElementById("color").value = wine.identity.color;
  }
}

/* ------------------------------------------------------------
   SAUVEGARDE
------------------------------------------------------------ */
async function saveWine() {
  const wine = {
    id: editingId || dbGenerateId(),
    identity: {
      cuvee: cuvee.value,
      producer: producer.value,
      appellation: appellellation.value,
      vintage: parseInt(vintage.value),
      alcohol: parseFloat(alcohol.value),
      region: region.value,
      country: country.value,
      color: color.value,
      grapes: grapes.value.split(",").map(s => s.trim())
    },
    tastingProfile: {
      description: desc.value,
      aromas: aromas.value.split(",").map(s => s.trim())
    },
    aging: {
      drinkFrom: drinkFrom.value,
      drinkTo: drinkTo.value
    },
    foodPairings: food.value.split(",").map(s => s.trim()),
    purchase: {
      date: pDate.value,
      price: parseFloat(pPrice.value),
      quantity: parseInt(qty.value)
    },
    ratings: {
      userScore: parseFloat(uScore.value),
      aiScore: 4.2 // placeholder IA
    }
  };

  if (editingId) {
    await dbUpdateWine(editingId, wine);
  } else {
    await dbAddWine(wine);
  }

  loadWines();
  openScreen("listView");
}

/* ------------------------------------------------------------
   AFFICHAGE DU DÉTAIL
------------------------------------------------------------ */
function renderDetail(w) {
  const d = document.getElementById("detailView");

  d.innerHTML = `
    <h2>${w.identity.cuvee} (${w.identity.vintage})</h2>

    <div class="card">
      <p><b>Producteur :</b> ${w.identity.producer}</p>
      <p><b>Appellation :</b> ${w.identity.appellation}</p>
      <p><b>Région :</b> ${w.identity.region}</p>
      <p><b>Cépage :</b> ${w.identity.grapes.join(", ")}</p>
      <p><b>Alcool :</b> ${w.identity.alcohol}%</p>
    </div>

    <div class="card">
      <p><b>Description :</b><br>${w.tastingProfile.description}</p>
      <p><b>Arômes :</b> ${w.tastingProfile.aromas.join(", ")}</p>
    </div>

    <div class="card">
      <p><b>À boire :</b> ${w.aging.drinkFrom} → ${w.aging.drinkTo}</p>
    </div>

    <div class="card">
      <p><b>Accords :</b> ${w.foodPairings.join(", ")}</p>
    </div>

    <div class="card">
      <p><b>Achat :</b> ${w.purchase.date}</p>
      <p><b>Prix :</b> ${w.purchase.price} €</p>
      <p><b>Quantité :</b> ${w.purchase.quantity}</p>
      <p><b>Note perso :</b> ${w.ratings.userScore}/5</p>
      <p><b>Note IA :</b> ${w.ratings.aiScore}/5</p>
    </div>

    <button class="btn secondary" onclick="openScreen('listView')">Retour</button>
  `;
}