// 白(に近い)背景を透過させる共通処理。GameScene・TrainingSceneなど
// 同じテクスチャキーを使う複数シーンから呼べるように共通化してある。
export function chromaKeyWhite(scene, key, fullThreshold = 245, partialThreshold = 225) {
  // シーン再生成時にテクスチャは使い回されるので、処理済みなら再適用しない
  if (scene.textures.get(key).chromaKeyed) return;
  const source = scene.textures.get(key).getSourceImage();
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(source, 0, 0);
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;
  const fadeRange = fullThreshold - partialThreshold;
  for (let i = 0; i < d.length; i += 4) {
    const minc = Math.min(d[i], d[i + 1], d[i + 2]);
    if (minc > fullThreshold) {
      d[i + 3] = 0;
    } else if (minc > partialThreshold) {
      d[i + 3] = Math.round((d[i + 3] * (fullThreshold - minc)) / fadeRange);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  scene.textures.remove(key);
  const newTexture = scene.textures.addCanvas(key, canvas);
  newTexture.chromaKeyed = true;
}
