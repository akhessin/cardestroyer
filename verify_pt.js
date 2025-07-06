
const pt = JSON.parse(require("fs").readFileSync("src/locales/pt.json", "utf8"));
console.log("errors.notEnoughCoins:", pt.errors.notEnoughCoins ? "✓" : "✗");
console.log("levelSelect.cityDesc:", pt.levelSelect.cityDesc ? "✓" : "✗");
console.log("levelSelect.highwayDesc:", pt.levelSelect.highwayDesc ? "✓" : "✗");
console.log("levelSelect.mountainDesc:", pt.levelSelect.mountainDesc ? "✓" : "✗");
console.log("levelSelect.spaceDesc:", pt.levelSelect.spaceDesc ? "✓" : "✗");
console.log("levelSelect.zones.city:", pt.levelSelect.zones.city ? "✓" : "✗");
console.log("levelSelect.zones.highway:", pt.levelSelect.zones.highway ? "✓" : "✗");
console.log("levelSelect.zones.mountain:", pt.levelSelect.zones.mountain ? "✓" : "✗");
console.log("levelSelect.zones.space:", pt.levelSelect.zones.space ? "✓" : "✗");
console.log("shop.abilities:", pt.shop.abilities ? "✓" : "✗");
console.log("shop.cost:", pt.shop.cost ? "✓" : "✗");
console.log("shop.description:", pt.shop.description ? "✓" : "✗");
console.log("shop.owned:", pt.shop.owned ? "✓" : "✗");
console.log("shop.stats:", pt.shop.stats ? "✓" : "✗");
console.log("shop.subtitle:", pt.shop.subtitle ? "✓" : "✗");
console.log("shop.unlockLevel:", pt.shop.unlockLevel ? "✓" : "✗");
console.log("superSkills.title:", pt.superSkills.title ? "✓" : "✗");

