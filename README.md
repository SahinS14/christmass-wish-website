# Saxmi

Local recreation of the DilSeCraft Christmas demo. The scene uses the original publicly served 3D models, animation clips, voice clips, and Three.js libraries, stored under `public/`.

## Run

Install Node.js, then:

```sh
npm start
```

Open http://127.0.0.1:3000 . The original demo path also works at /gifts/demo/christmas. Set PORT to use another port.

Select **Open your gift** to begin. Use the on-screen controls or keyboard to explore. The scene requires a browser with WebGL support.

The sample names and letter are in the `__GIFT_CFG__` object at the start of `public/index.html`. The scene and interface are in that same file. Models are in `public/assets/models`.

Source: https://dilsecraft.com/gifts/demo/christmas . The town plays Joy to the World and the Love Museum plays Perfect. Browsers may require a tap before playing audio.


## Wishes and messages

After the Christmas letter, the recipient can save a wish and a message.
Each step is saved to private Vercel Blob storage in production. Drafts and
the current step are retained in the browser across refreshes.

Open /wishes on the deployed site to read the inbox. Enter the owner key
stored in the local .owner-access file. Keep this file private. The matching
OWNER_VIEW_KEY is configured in Vercel production.

For local development, run npm start. Responses are stored under .data/
and the same owner key is used. Production requires the connected private
Blob store and OWNER_VIEW_KEY environment variable.
