// Schimba aici numele botului si numarul tau (cu prefix de tara, fara + si fara spatii).
// Exemplu Romania: "40722123456"
module.exports = {
  botName: "MorteX Bot",
  ownerName: "cosmin12",
  ownerNumbers: (process.env.OWNER_NUMBER || "40700000000").split(",").map((s) => s.trim()),
  prefix: ".",
  // Optional: daca pui aici numarul botului, la prima pornire primesti cod de asociere
  // in loc de QR. Lasa gol pentru QR.
  pairingNumber: process.env.PAIRING_NUMBER || "",
};
