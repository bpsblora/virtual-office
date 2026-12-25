import { layoutModel } from "./layout.js";
self.onmessage = ({ data: { sources, colliders, layout } }) => {
  try {
    const model = layoutModel(sources, colliders);
    self.postMessage({ layout: model.inspect(layout).data });
  } catch (error) {
    self.postMessage({ error: error.message, draft: error.draft });
  }
};
