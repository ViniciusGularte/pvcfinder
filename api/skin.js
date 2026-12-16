// Resolve Java skins server-side, as in the original PVC lobby.
module.exports = async function handler(req, res) {
  const name = req.query.name;
  if (typeof name !== "string" || !/^\w{1,16}$/.test(name)) {
    return res.status(400).end();
  }
  const signal = AbortSignal.timeout(7000);
  async function get(url) {
    const response = await fetch(url, { signal, redirect: "error" });
    if (!response.ok || response.status === 204) {
      throw new Error("Skin lookup failed");
    }
    return response;
  }
  try {
    const { id } = await (await get(
      "https://api.mojang.com/users/profiles/minecraft/" + name
    )).json();
    if (!/^[a-f0-9]{32}$/i.test(id)) return res.status(404).end();
    const profile = await (await get(
      "https://sessionserver.mojang.com/session/minecraft/profile/" + id
    )).json();
    const property = profile.properties.find(p => p.name === "textures");
    const data = JSON.parse(Buffer.from(property.value, "base64").toString());
    const url = data.textures?.SKIN?.url;
    if (!/^https?:\/\/textures\.minecraft\.net\/texture\/[a-f0-9]{1,64}$/i.test(url)) {
      return res.status(404).end();
    }
    const image = await get(url.replace(/^http:/, "https:"));
    const png = Buffer.from(await image.arrayBuffer());
    if (png.toString("hex", 0, 8) !== "89504e470d0a1a0a") throw new Error("Invalid PNG");
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=1800");
    res.end(png);
  } catch {
    res.status(502).end();
  }
};
