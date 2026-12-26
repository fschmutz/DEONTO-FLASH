// Bouton « Recharger » : charge la dernière version par le service worker.

/** Se résout quand `worker` a rangé ses fichiers et pris la main, ou qu'il a échoué. */
const termine = (worker) =>
  new Promise((fini) => {
    const verifier = () => {
      if (['activated', 'redundant'].includes(worker.state)) fini();
    };
    worker.addEventListener('statechange', verifier);
    verifier();
  });

async function chercherDerniereVersion(workers) {
  const notre = await workers.getRegistration();
  await notre.update();
  const suivant = notre.installing ?? notre.waiting;
  if (suivant) await termine(suivant);
}

/**
 * Rien n'est désinscrit : sans worker, la page viendrait du cache du navigateur, vieux de
 * 10 minutes au plus, et la liste des workers est commune à toutes les applications du
 * site. Hors ligne, ou quand le serveur n'a pas répondu après `patience` ms, la copie
 * enregistrée s'ouvre de nouveau.
 */
export async function rechargerDerniereVersion(
  workers = navigator.serviceWorker,
  page = location,
  patience = 5000
) {
  let minuterie;
  const assez = new Promise((fini) => {
    minuterie = setTimeout(fini, patience);
  });
  try {
    await Promise.race([chercherDerniereVersion(workers), assez]);
  } catch {
    /* hors ligne, ou pas de service worker ici : il ne reste que le rechargement simple */
  }
  clearTimeout(minuterie);
  page.reload();
}
