// Edit nilai di bawah untuk mengganti nama, bio, avatar, dan daftar tautan Anda.
// Tautan dengan `url` kosong akan dilewati; `icon` boleh diisi emoji atau dihapus.
// Gunakan `children: [{ label, url?, icon?, github?, gdrive? }]` sebagai pengganti `url` untuk folder sub-daftar (`github`/`gdrive` membuka panel unduhan).
const SITE = {
  name: "Do Radins",
  bio: "All my links in one place.",
  avatar: "assets/foto-saya.jpg",
  links: [
    {
      label: "Project Gabut",
      children: [
        { label: "Overlay Keyboard", github: "https://github.com/Rsyn21/CursorClick-Input-Overlay/releases", gdrive: "https://drive.google.com/drive/folders/1ZSLIg85pLGSOCSeGIqwdcFT_DDus_HXV?usp=sharing" },
        { label: "KalkulatorRoleplay", url: "https://koplingcalcu.netlify.app/" },
      ]
    },
    { label: "Youtube", url: "https://www.youtube.com/@Do.Radins" },
    { label: "Tiktok", url: "https://www.tiktok.com/@do.radins?is_from_webapp=1&sender_device=pc" },
    { label: "Instagram", url: "https://www.instagram.com/do.radins/" },
    { label: "Saweria", url: "https://saweria.co/doradin" },
    { label: "Discord Comunity", url: "https://discord.gg/pFZyCsRmyu" }
  ]
};
