// Français
window.I18N = window.I18N || {};
I18N.fr = {
  name: 'Français',
  locale: 'fr-FR',
  ui: {
    'app.name': 'Télécommande intelligente',
    'close': 'Fermer', 'cancel': 'Annuler', 'save': 'Enregistrer', 'del': 'Supprimer', 'add': 'Ajouter', 'ok': 'OK', 'loading': 'Chargement…',
    'aria.device': 'Choisir un appareil',
    'dev.none': 'Aucune TV sélectionnée', 'dev.tapToPair': 'Touchez pour associer une TV',
    'st.connected': 'Connecté', 'st.connecting': 'Connexion…', 'st.pairing': "En attente d'association", 'st.disconnected': 'Non connecté — touchez',
    'st.error': 'Erreur', 'st.waking': 'Allumage de la TV…', 'st.off': 'Éteinte', 'st.noServer': 'Pas de connexion au serveur', 'st.retrying': 'Nouvelle tentative…',
    'err.noServer': 'Non connecté au serveur', 'err.timeout': "Délai d'attente dépassé",
    'aria.power': 'Marche/Arrêt', 'btn.source': 'Source', 'btn.settings': 'Réglages', 'btn.mute': 'Muet',
    'aria.mode': 'Mode de contrôle', 'mode.dpad': 'Flèches', 'mode.swipe': 'Glisser', 'mode.mouse': 'Souris',
    'aria.up': 'Haut', 'aria.down': 'Bas', 'aria.left': 'Gauche', 'aria.right': 'Droite',
    'tp.swipe': 'Glisser = direction · Toucher = OK<br><small>Glisser et maintenir = défilement rapide</small>',
    'tp.mouse': 'Mode souris : glisser = pointeur · toucher = clic<br><small>Glisser à deux doigts = faire défiler la page</small>',
    'btn.back': 'Retour', 'btn.home': 'Accueil', 'btn.menu': 'Menu', 'btn.more': 'Plus',
    'aria.volUp': 'Volume +', 'aria.volDown': 'Volume −', 'aria.chUp': 'Chaîne suivante', 'aria.chDown': 'Chaîne précédente',
    'aria.rew': 'Retour rapide', 'aria.ff': 'Avance rapide',
    'vol.label': 'VOL', 'vol.labelN': 'VOL {n}', 'vol.labelMuted': 'MUET', 'ch.label': 'CH',
    'apps.all': 'Tout…', 'apps.scAdd': '＋ Scénario', 'app.opening': 'Ouverture de {name}…',
    'tv.offPressPower': "TV éteinte — appuyez d'abord sur Marche",
    'kbd.open': 'Écrire au clavier', 'kbd.title': 'Écrire sur la TV', 'kbd.ph': 'Écrivez ici — les lettres arrivent aussitôt dans le champ de texte de la TV.',
    'kbd.clear': 'Effacer', 'kbd.paste': 'Coller', 'kbd.mic': 'Saisie vocale', 'kbd.send': 'Envoyer ↵',
    'sync.live': 'En direct', 'sync.sending': 'Envoi…', 'sync.error': 'Erreur', 'kbd.sent': 'Envoyé ✓',
    'kbd.focusOk': 'Un champ de texte est ouvert sur la TV ✓ — ce que vous tapez y est envoyé.',
    'kbd.focusNone': "Aucun champ de texte système détecté sur la TV. Sélectionnez un champ de texte sur la TV. Les applis comme YouTube et Netflix utilisent leur propre clavier : le texte ne leur parvient pas.",
    'kbd.noReg': "La TV n'a pas répondu à l'enregistrement du clavier à distance. Envoyez le journal de diagnostic.",
    'kbd.pasteFail': 'Impossible de lire le presse-papiers — appui long pour coller', 'mic.none': "Aucune reconnaissance vocale sur ce téléphone",
    'dev.title': 'Téléviseurs', 'dev.saved': 'Enregistrées', 'dev.selected': 'Sélectionnée', 'dev.connect': 'Connecter', 'dev.select': 'Choisir',
    'dev.scan': 'Rechercher des TV', 'dev.scanAgain': 'Relancer', 'dev.searching': 'Recherche…', 'dev.found': 'Trouvées sur le réseau', 'dev.pair': 'Associer',
    'dev.noneNew': 'Aucune nouvelle TV trouvée.', 'dev.noneFound': "Aucune TV trouvée. La TV est-elle allumée et sur le même réseau Wi-Fi ? Vous pouvez aussi l'ajouter par adresse IP.",
    'dev.manual': 'Ajouter par adresse IP', 'dev.addPair': 'Ajouter et associer', 'dev.guide': "📘 Guide d'installation", 'dev.appSettings': "⚙ Réglages de l'appli",
    'type.auto': 'Détection automatique', 'type.samsung': 'Samsung (Tizen)', 'type.lg': 'LG (webOS)', 'type.androidtv': 'Android TV / Google TV',
    'type.roku': 'Roku', 'type.sony': 'Sony Bravia (contrôle IP)', 'type.philips': 'Philips (JointSpace)',
    'pair.connecting': 'Connexion…', 'pair.confirmTitle': 'Confirmez sur la TV', 'pair.pskTitle': 'Saisissez la clé', 'pair.pinTitle': 'Saisissez le code',
    'pair.defaultMsg': 'Connexion à la TV. Vérifiez que la TV est allumée et sur le même réseau.',
    'pair.confirm': 'Confirmer', 'pair.help': 'Aide', 'pair.verifying': 'Vérification…', 'pair.connected': 'Connecté ✓', 'pair.error': 'Erreur de connexion',
    'more.title': 'Chiffres et autres touches', 'key.info': 'Info', 'key.guide': 'Guide', 'key.prev': 'Précédent', 'key.stop': 'Stop',
    'key.next': 'Suivant', 'key.exit': 'Quitter', 'key.home': 'Accueil', 'key.back': 'Retour', 'key.playPause': 'Lecture/Pause', 'key.mute': 'Muet',
    'aria.red': 'Rouge', 'aria.green': 'Vert', 'aria.yellow': 'Jaune', 'aria.blue': 'Bleu',
    'cast.btn': 'Afficher une photo / vidéo du téléphone', 'cast.sending': 'Envoi vers la TV…', 'cast.opened': 'Ouvert sur la TV : {name}',
    'cast.showing': 'Affiché sur la TV', 'cast.stop': 'Arrêter', 'cast.stopped': 'Affichage arrêté', 'share.opening': 'Ouverture sur la TV ✓',
    'timer.title': 'Minuterie de veille', 'timer.info': "La TV s'éteint d'elle-même à la fin du délai.",
    'timer.infoActive': "{name} s'éteindra à {time} (encore {left})", 'timer.infoFade': ' ; le volume baissera doucement dans les dernières minutes',
    'unit.min': 'min', 'unit.hour': 'h', 'unit.oneHalf': '1,5', 'time.m': '{m} min', 'time.h': '{h} h', 'time.hm': '{h} h {m}',
    'timer.customPh': 'Durée libre (minutes)', 'timer.set': 'Régler', 'timer.fade': "Baisser doucement le volume dans les 5 dernières minutes avant l'arrêt",
    'timer.cancel': 'Annuler la minuterie', 'timer.setFlash': 'Arrêt dans {left}', 'timer.badMin': 'Saisissez une durée entre 1 et 720 minutes',
    'timer.cancelled': 'Minuterie annulée', 'timer.fired': 'Minuterie : TV éteinte',
    'sched.title': 'Programmation quotidienne', 'sched.on': 'Allumer', 'sched.off': 'Éteindre', 'sched.daily': 'Tous les jours', 'sched.enabled': 'Activée',
    'sched.noteOn': "« Allumer » nécessite que l'allumage par le réseau soit activé sur la TV (LG : Paramètres → Général → Allumer la TV via mobile).",
    'sched.noteWifi': "À l'heure prévue, le téléphone doit être sur le même Wi-Fi que la TV. S'il est en veille, l'action peut avoir quelques minutes de retard.",
    'vol.title': 'Volume', 'vol.mute': 'Couper le son', 'vol.unmute': 'Rétablir le son',
    'src.title': 'Sources et applis', 'src.inputs': 'Sources', 'src.apps': 'Applis', 'src.filterPh': 'Rechercher une appli…',
    'src.noMatch': 'Aucune appli correspondante.', 'src.noList': "Impossible d'obtenir la liste des applis.", 'src.selected': '{name} sélectionné',
    'ch.title': 'Chaînes', 'ch.filterPh': 'Nom ou numéro de chaîne…', 'ch.name': 'Chaîne {n}', 'ch.fav': 'Favori',
    'ch.none': 'Aucune chaîne trouvée. La liste ne contient que les chaînes antenne/satellite de la TV.',
    'sc.title': 'Scénario', 'sc.name': 'Nom', 'sc.namePh': 'Mode cinéma',
    'sc.t.on': 'Allumer la TV', 'sc.t.app': 'Ouvrir une appli', 'sc.t.volume': 'Régler le volume', 'sc.t.input': 'Changer de source', 'sc.t.key': 'Appuyer sur une touche',
    'sc.t.wait': 'Attendre (secondes)', 'sc.t.off': 'Éteindre la TV',
    'sc.l.on': 'Allumer la TV', 'sc.l.off': 'Éteindre la TV', 'sc.l.app': 'Appli : {v}', 'sc.l.input': 'Source : {v}', 'sc.l.key': 'Touche : {v}',
    'sc.l.volume': 'Volume : {v}', 'sc.l.wait': 'Attendre : {v} s',
    'sc.stepAdd': 'Ajouter une étape', 'sc.saveRun': 'Enregistrer et lancer', 'sc.pin': "Ajouter à l'écran d'accueil", 'sc.noSteps': "Aucune étape pour l'instant. Ajoutez des étapes ci-dessous ; elles s'exécutent dans l'ordre.",
    'sc.needName': 'Donnez un nom au scénario', 'sc.needStep': 'Ajoutez au moins une étape', 'sc.needValue': 'Choisissez une valeur pour cette étape',
    'sc.noInput': 'Aucune source', 'sc.running': '{name} en cours…', 'sc.done': '{name} terminé ✓', 'sc.saved': 'Scénario enregistré ✓',
    'sc.confirmDel': 'Supprimer ce scénario ?', 'pin.sent': 'Demande de raccourci envoyée', 'pin.unsupported': "Votre écran d'accueil ne permet pas d'ajouter des raccourcis",
    'shortcut.toggle': 'TV Marche/Arrêt',
    'edit.title': "Réglages de l'appareil", 'edit.mac': 'Adresse MAC', 'edit.macNote': '(pour allumer la TV éteinte)', 'edit.unpair': "Réinitialiser l'association",
    'edit.notif': 'Afficher la télécommande dans les notifications', 'edit.pin': "Ajouter un raccourci « Marche/Arrêt » à l'écran d'accueil", 'edit.saved': 'Enregistré ✓',
    'edit.unpaired': 'Association réinitialisée. La TV demandera à nouveau une confirmation à la prochaine connexion.', 'edit.confirmDel': 'Supprimer cette TV ?',
    'diag.title': 'Journal de diagnostic', 'diag.note': "Ouvrez-le juste après le problème et envoyez une capture d'écran ou le texte copié.",
    'diag.refresh': 'Actualiser', 'diag.copy': 'Copier', 'diag.empty': '(journal vide)', 'diag.copied': 'Copié ✓', 'diag.copyFail': 'Copie impossible ; faites un appui long sur le texte pour le sélectionner',
    'set.title': "Réglages de l'appli", 'set.lang': 'Langue', 'set.langAuto': 'Langue du téléphone ({lang})', 'set.awake': "Garder l'écran allumé",
    'set.aw0': 'Non (réglage du téléphone)', 'set.aw1': "S'éteint 1 minute après la dernière touche", 'set.aw3': "S'éteint 3 minutes après la dernière touche (recommandé)",
    'set.aw10': "S'éteint 10 minutes après la dernière touche", 'set.awAlways': "Toujours allumé tant que l'appli est ouverte",
    'set.volKeys': 'Les touches de volume du téléphone règlent le volume de la TV', 'set.haptics': 'Vibrer à chaque touche',
    'guide.title': "Guide d'installation",
  },
  native: [
    [`Philips TV yanıt verdi ama kumanda arayüzü (JointSpace) bulunamadı.`, `La TV Philips a répondu, mais son interface de télécommande (JointSpace) est introuvable.`],
    [`WebSocket el sıkışması başarısız`, `Échec de la négociation WebSocket`],
    [`TV eşleştirmeyi kesti (%s). TV'de "Android TV Remote Service" uygulaması eski olabilir; Philips ise bu TV'yi "Philips (JointSpace)" türüyle ekleyin.`, `La TV a interrompu l'association (%s). L'appli « Android TV Remote Service » de la TV n'est peut-être pas à jour ; pour une Philips, ajoutez cette TV avec le type « Philips (JointSpace) ».`],
    [`TV eşleşmeyi tanımıyor. Tekrar bağlanınca yeni kod istenecek.`, `La TV ne reconnaît plus l'association. Un nouveau code sera demandé à la prochaine connexion.`],
    [`Android TV kumanda servisi kapalı (6467). TV açık mı? TV'de "Android TV Remote Service" yüklü ve güncel olmalı. Philips ise "Philips (JointSpace)" türünü deneyin.`, `Le service de télécommande Android TV est fermé (6467). La TV est-elle allumée ? « Android TV Remote Service » doit être installé et à jour sur la TV. Pour une Philips, essayez le type « Philips (JointSpace) ».`],
    [`Android TV'ye bağlanılamadı (6467): %s`, `Impossible de se connecter à l'Android TV (6467) : %s`],
    [`Kod hatalı`, `Code incorrect`],
    [`TV eşleştirmeyi reddetti (%s)`, `La TV a refusé l'association (%s)`],
    [`TV ekranında görünen 6 haneli kodu girin.`, `Saisissez le code à 6 caractères affiché sur la TV.`],
    [`Kod girilmedi (zaman aşımı)`, `Aucun code saisi (délai dépassé)`],
    [`Şu an kod beklenmiyor`, `Aucun code n'est attendu pour le moment`],
    [`Kod hatalı, TV'deki kodu tekrar girin`, `Code incorrect, saisissez à nouveau le code affiché sur la TV`],
    [`Android TV yanıt vermedi`, `L'Android TV n'a pas répondu`],
    [`TV bağlı değil`, `TV non connectée`],
    [`Bilinmeyen tuş: %s`, `Touche inconnue : %s`],
    [`Cihaz bulunamadı`, `Appareil introuvable`],
    [`Desteklenmeyen tür: %s`, `Type non pris en charge : %s`],
    [`Bilinmeyen komut: %s`, `Commande inconnue : %s`],
    [`TV açılmadı veya bağlanılamadı`, `La TV ne s'est pas allumée ou est injoignable`],
    [`IP adresi gerekli`, `Adresse IP requise`],
    [`TV türü algılanamadı. Türü elle seçin.`, `Impossible de détecter le type de TV. Choisissez le type manuellement.`],
    [`TV medyayı reddetti (%s)`, `La TV a refusé le média (%s)`],
    [`TV'ye %s adresinde ulaşılamıyor. TV kapalı olabilir ya da ağ adresi değişmiş olabilir; uygulama TV'yi ağda arıyor…`, `TV injoignable à l'adresse %s. Elle est peut-être éteinte ou son adresse réseau a changé ; l'appli la recherche sur le réseau…`],
    [`Bu TV PIN istemiyor`, `Cette TV ne demande pas de code PIN`],
    [`Bu uygulama TV'de bulunamadı`, `Cette appli est introuvable sur la TV`],
    [`TV uygulamayı açmadı (DIAL %s)`, `La TV n'a pas ouvert l'appli (DIAL %s)`],
    [`Bu TV için uygulama başlatma desteklenmiyor`, `Le lancement d'applis n'est pas pris en charge sur cette TV`],
    [`Bu TV ses seviyesini bildirmiyor`, `Cette TV n'indique pas son volume`],
    [`Bu TV'de ses seviyesi doğrudan ayarlanamıyor`, `Le volume ne peut pas être réglé directement sur cette TV`],
    [`Bu TV'de kaynak listesi desteklenmiyor`, `La liste des sources n'est pas prise en charge sur cette TV`],
    [`Bu TV'de kanal listesi desteklenmiyor`, `La liste des chaînes n'est pas prise en charge sur cette TV`],
    [`Bu TV'ye bağlantı gönderilemiyor`, `Impossible d'envoyer des liens à cette TV`],
    [`Bu TV ağdan medya oynatmayı (DLNA) desteklemiyor ya da bu özellik TV'de kapalı.`, `Cette TV ne prend pas en charge la lecture de médias en réseau (DLNA), ou la fonction est désactivée sur la TV.`],
    [`TV'nin MAC adresi bilinmiyor. TV açıkken uygulamayla bir kez bağlanın ya da TV'de Ayarlar → Genel → Bu TV hakkında bölümündeki MAC adresini cihaz ayarlarına (⋯) girin.`, `L'adresse MAC de la TV est inconnue. Connectez-vous une fois avec l'appli pendant que la TV est allumée, ou saisissez dans les réglages de l'appareil (⋯) l'adresse MAC indiquée dans Paramètres → Général → À propos de ce téléviseur.`],
    [`Geçersiz MAC adresi: %s`, `Adresse MAC non valide : %s`],
    [`Geçersiz MAC adresi`, `Adresse MAC non valide`],
    [`Önce bir TV seçin`, `Choisissez d'abord une TV`],
    [`Yalnızca fotoğraf ve video gönderilebilir`, `Seules les photos et vidéos peuvent être envoyées`],
    [`Dosya seçici açılamadı`, `Impossible d'ouvrir le sélecteur de fichiers`],
    [`Telefonun ağ adresi bulunamadı`, `Adresse réseau du téléphone introuvable`],
    [`LG eşleştirme hatası: %s`, `Erreur d'association LG : %s`],
    [`LG TV kumanda bağlantısını kabul etmiyor. TV'de şunu açın: Ayarlar → Ağ → "LG Connect Apps" = Açık (yeni modellerde: Ayarlar → Genel → Cihazlar → "Mobil TV Açık" / harici cihaz bağlantısı). TV tamamen açık olmalı.`, `La TV LG n'accepte pas la connexion de la télécommande. Sur la TV, activez : Paramètres → Réseau → « LG Connect Apps » = Activé (modèles récents : Paramètres → Général → Appareils → « Allumer la TV via mobile » / connexion d'appareil externe). La TV doit être complètement allumée.`],
    [`LG TV'ye bağlanılamadı — %s`, `Impossible de se connecter à la TV LG — %s`],
    [`TV ekranındaki bağlantı isteğini "Kabul Et" ile onaylayın.`, `Confirmez la demande de connexion sur l'écran de la TV avec « Accepter ».`],
    [`Eşleştirme zaman aşımı`, `Délai d'association dépassé`],
    [`TV yanıt vermedi`, `La TV n'a pas répondu`],
    [`TV bu komuta izin vermiyor (%s). Cihaz ayarlarından eşleşmeyi sıfırlayıp tekrar eşleştirin.`, `La TV n'autorise pas cette commande (%s). Réinitialisez l'association dans les réglages de l'appareil, puis associez à nouveau.`],
    [`İmleç bağlantısı yok`, `Pas de connexion du pointeur`],
    [`Tuş gönderilemedi`, `Impossible d'envoyer la touche`],
    [`Philips eşleşmesi geçersiz. Cihaz ayarlarından eşleşmeyi sıfırlayın.`, `L'association Philips n'est pas valide. Réinitialisez l'association dans les réglages de l'appareil.`],
    [`Philips hata %s`, `Erreur Philips %s`],
    [`Philips TV'ye ulaşılamadı (1925/1926). TV açık mı? Eski modellerde TV'de JointSpace'i açmak gerekebilir.`, `TV Philips injoignable (1925/1926). La TV est-elle allumée ? Sur les anciens modèles, il peut falloir activer JointSpace sur la TV.`],
    [`Philips eşleştirme isteği reddedildi (%s)`, `La demande d'association Philips a été refusée (%s)`],
    [`TV ekranında görünen 4 haneli PIN'i girin.`, `Saisissez le code PIN à 4 chiffres affiché sur la TV.`],
    [`PIN girilmedi (zaman aşımı)`, `Aucun PIN saisi (délai dépassé)`],
    [`Şu an PIN beklenmiyor`, `Aucun PIN n'est attendu pour le moment`],
    [`PIN kabul edilmedi, TV'deki PIN'i tekrar girin`, `PIN refusé, saisissez à nouveau le PIN affiché sur la TV`],
    [`Uygulama bulunamadı`, `Appli introuvable`],
    [`Philips JointSpace yazı göndermeyi desteklemiyor. Klavye için bu TV'yi "Android TV" türüyle de ekleyin.`, `Philips JointSpace ne permet pas d'envoyer du texte. Pour le clavier, ajoutez aussi cette TV avec le type « Android TV ».`],
    [`Roku'da "Mobil uygulamalarla kontrol" kapalı`, `« Contrôle par applications mobiles » est désactivé sur le Roku`],
    [`Roku'ya yalnızca YouTube bağlantısı gönderilebilir`, `Seuls les liens YouTube peuvent être envoyés à un Roku`],
    [`Samsung TV kumanda bağlantısını kabul etmiyor. TV tamamen açık mı? Ayarlar → Genel → Harici Cihaz Yöneticisi → Cihaz Bağlantı Yöneticisi'nde erişimi açın.`, `La TV Samsung n'accepte pas la connexion de la télécommande. La TV est-elle complètement allumée ? Autorisez l'accès dans Paramètres → Général → Gestionnaire de périphériques externes → Gestionnaire de connexion de périphériques.`],
    [`Samsung TV'ye bağlanılamadı — %s`, `Impossible de se connecter à la TV Samsung — %s`],
    [`TV ekranındaki "İzin Ver" istemini onaylayın.`, `Confirmez la demande « Autoriser » sur l'écran de la TV.`],
    [`Onay zaman aşımı`, `Délai de confirmation dépassé`],
    [`Bağlantı kapandı`, `Connexion fermée`],
    [`TV bağlantıyı reddetti (TV ayarlarından izin verin)`, `La TV a refusé la connexion (autorisez-la dans les réglages de la TV)`],
    [`PSK hatalı`, `PSK incorrecte`],
    [`Sony hata`, `Erreur Sony`],
    [`TV'de IP kontrolü için belirlediğiniz Ön Paylaşımlı Anahtarı (PSK) girin.`, `Saisissez la clé pré-partagée (PSK) définie pour le contrôle IP sur la TV.`],
    [`PSK hatalı, tekrar girin.`, `PSK incorrecte, saisissez-la à nouveau.`],
    [`Bu TV'de bu tuş yok`, `Cette TV n'a pas cette touche`],
    [`Geçersiz yanıt`, `Réponse non valide`],
    [`WebSocket reddedildi: %s`, `WebSocket refusé : %s`],
    [`Bağlantı kapalı`, `Connexion fermée`],
    [`Bağlantı koptu`, `Connexion perdue`],
    [`TV açılıyor…`, `Allumage de la TV…`],
    [`TV açılmadı. TV'de Ayarlar → Genel → Mobil TV Açık ayarı açık mı? (%s)`, `La TV ne s'est pas allumée. Le réglage Paramètres → Général → Allumer la TV via mobile est-il activé sur la TV ? (%s)`],
    [`TV açılmadı. TV'de Ayarlar → Genel → Mobil TV Açık ayarı açık mı?`, `La TV ne s'est pas allumée. Le réglage Paramètres → Général → Allumer la TV via mobile est-il activé sur la TV ?`],
  ],
  frag: [
    ['(şifreli)', '(chiffré)'], ['kapalı (bağlantı reddedildi)', 'fermé (connexion refusée)'], ["TV'ye ulaşılamıyor", 'TV injoignable'],
    ['zaman aşımı', 'délai dépassé'], ['güvenli bağlantı kurulamadı', 'échec de la connexion sécurisée'], [', hata ', ', erreur '],
  ],
  guide: `
      <p class="muted small">Les noms des menus varient un peu selon le modèle et l'année ; cherchez l'option la plus proche.</p>
      <details class="guide-sec" data-g="genel" open>
        <summary>🚀 Démarrage rapide (toutes les TV)</summary>
        <ol>
          <li><b>Allumez la TV</b> et vérifiez qu'elle est sur le <b>même réseau Wi-Fi</b> que votre téléphone. N'utilisez ni réseau invité ni VPN.</li>
          <li>Ouvrez ci-dessous la section de <b>votre marque de TV</b> et activez une fois sur la TV le réglage indiqué.</li>
          <li>Dans l'appli, touchez le nom de la TV en haut → <b>Rechercher des TV</b>. Quand votre TV apparaît, touchez <b>Associer</b>.</li>
          <li>Si la TV n'est pas trouvée, utilisez <b>Ajouter par adresse IP</b>. L'adresse IP figure dans les paramètres réseau de la TV (ex. 192.168.1.35).</li>
          <li><b>Acceptez la demande</b> sur l'écran de la TV, ou saisissez dans l'appli le <b>code</b> affiché à l'écran.</li>
          <li>Après une première connexion avec la TV allumée, l'appli la mémorise. Ensuite, elle <b>se connecte automatiquement</b> et peut allumer la TV (si la TV le permet). Si l'adresse réseau de la TV change, l'appli la retrouve seule sur le réseau.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="lg">
        <summary>LG (webOS)</summary>
        <ol>
          <li>Activez la connexion de la télécommande : <span class="path">Paramètres → Réseau → LG Connect Apps → Activé</span><br><small>Sur les modèles récents : <span class="path">Paramètres → Général → Appareils → Connexion d'appareil externe</span></small></li>
          <li>Pour l'allumer quand elle est éteinte : <span class="path">Paramètres → Général → Allumer la TV via mobile (Allumer via Wi-Fi) → Activé</span>. C'est plus fiable si <span class="path">Démarrage rapide+</span> est aussi activé.</li>
          <li>Association : confirmez la demande sur l'écran de la TV en appuyant sur <b>Accepter</b> avec la télécommande de la TV.</li>
          <li><b>Clavier :</b> fonctionne dans les champs de texte de la TV (réglages, mot de passe Wi-Fi, navigateur, recherche). Les applis comme YouTube et Netflix utilisent leur propre clavier : le texte ne leur parvient pas.</li>
          <li>Le <b>mode souris</b> (pointeur Magic Remote) n'existe que sur LG : onglet <b>Souris</b> de la télécommande.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="samsung">
        <summary>Samsung (Tizen, 2016 et après)</summary>
        <ol>
          <li>Association : à la première connexion, confirmez la demande <b>Autoriser</b> sur l'écran de la TV.</li>
          <li>Si vous l'avez refusée par erreur : autorisez l'appli dans <span class="path">Paramètres → Général → Gestionnaire de périphériques externes → Gestionnaire de connexion de périphériques → Liste des périphériques</span>.</li>
          <li>Pour l'allumer quand elle est éteinte : <span class="path">Paramètres → Général → Réseau → Paramètres experts → Allumer avec le mobile → Activé</span></li>
          <li><b>Clavier :</b> quand un champ de texte est ouvert sur la TV, tout ce que vous tapez est envoyé en entier.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="androidtv">
        <summary>Android TV / Google TV (Sony, Philips, TCL, Xiaomi, Hisense, Chromecast…)</summary>
        <ol>
          <li><b>Android TV Remote Service</b> (intégré à Google TV) doit être à jour sur la TV : Google Play sur la TV → Mes applications → mettre à jour.</li>
          <li>Association : saisissez dans l'appli le <b>code à 6 caractères</b> affiché sur la TV (lettres et chiffres).</li>
          <li><b>Clavier :</b> quand un champ de texte est ouvert sur la TV, le texte complet (accents compris) est envoyé. Si aucun champ n'est détecté, la saisie se fait lettre par lettre.</li>
          <li>L'allumage à distance dépend du réglage de veille réseau de la TV. Ex. Sony : <span class="path">Paramètres → Réseau → Démarrage à distance</span>, Philips : <span class="path">Sans fil et réseaux → Allumer avec Wi-Fi (WoWLAN)</span>.</li>
          <li>En cas d'erreur « service de télécommande fermé », redémarrez la TV et mettez à jour Remote Service.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="philips">
        <summary>Philips</summary>
        <ol>
          <li>Ajoutez d'abord une Philips sous Android avec le type <b>Android TV</b> (c'est ainsi que le clavier fonctionne).</li>
          <li>Si elle ne se connecte pas, ajoutez-la avec le type <b>Philips (JointSpace)</b> et saisissez le <b>code PIN à 4 chiffres</b> affiché sur la TV. Touches, marche/arrêt, volume et applis fonctionnent ainsi ; <b>le texte ne peut pas être envoyé</b>.</li>
          <li>Pour l'allumer quand elle est éteinte : <span class="path">Paramètres → Sans fil et réseaux → Filaire ou Wi-Fi → Allumer avec Wi-Fi (WoWLAN) → Marche</span></li>
          <li><b>Philips sans Android</b> (ex. séries PFS/PUS, Saphi) : pas de PIN, l'appli se connecte seule. Touches, volume, chaînes et marche/arrêt fonctionnent ; les applis comme YouTube et Netflix s'ouvrent via la fonction « ouvrir depuis le téléphone » (DIAL) de la TV ; seules celles autorisées par la TV sont affichées. <b>Souris et envoi de texte ne sont pas disponibles</b> sur ces TV (la TV ne les autorise pas via le réseau).</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="sony">
        <summary>Sony Bravia (contrôle IP)</summary>
        <ol>
          <li>Pour une Bravia sous Android, il est conseillé de l'ajouter comme <b>Android TV</b> (pour le clavier).</li>
          <li>Pour le contrôle IP : <span class="path">Paramètres → Réseau → Configuration du réseau domestique → Contrôle IP → Authentification → Normal et clé pré-partagée</span></li>
          <li>Dans le même menu, définissez une <b>clé pré-partagée</b> (ex. 1234) et saisissez-la dans l'appli lors de l'association.</li>
          <li>Pour l'allumer quand elle est éteinte : <span class="path">Paramètres → Réseau → Démarrage à distance → Activé</span></li>
        </ol>
      </details>
      <details class="guide-sec" data-g="roku">
        <summary>Roku (Roku TV, TCL/Hisense Roku, Roku Stick)</summary>
        <ol>
          <li><span class="path">Paramètres → Système → Paramètres système avancés → Contrôle par applications mobiles → Accès réseau → Par défaut</span></li>
          <li>Pas d'association nécessaire : la connexion se fait dès que la TV est trouvée.</li>
          <li><b>Clavier :</b> le texte complet est envoyé quand un champ de recherche est ouvert.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="ozellik">
        <summary>✨ Utiliser les fonctions</summary>
        <ul>
          <li><b>Écrire au clavier :</b> le bouton bleu en bas. Le texte arrive sur la TV au fil de la frappe ; <b>Envoyer</b> = Entrée. Le panneau s'ouvre tout seul quand un champ de texte s'ouvre sur la TV. Vous pouvez aussi dicter avec le micro.</li>
          <li><b>Flèches · Glisser · Souris :</b> les onglets au-dessus des flèches. En mode Glisser, faites glisser le doigt ; touchez pour OK.</li>
          <li><b>Volume et chaînes :</b> touchez <b>VOL</b> au centre → curseur de volume. <b>CH</b> → liste des chaînes et favoris (chaînes de la TV).</li>
          <li><b>Les touches de volume du téléphone</b> règlent le volume de la TV (désactivable dans les Réglages de l'appli).</li>
          <li><b>Source :</b> entrées HDMI et toutes les applis installées sur la TV.</li>
          <li><b>Minuterie</b> (horloge en haut à droite) : éteindre après un délai (le volume baisse doucement pendant les 5 dernières minutes) et allumer/éteindre chaque jour à heure fixe.</li>
          <li><b>Scénario :</b> <b>＋ Scénario</b> dans la rangée d'applis. Ex. « Mode cinéma » : allumer la TV → Netflix → volume 20. Toucher = lancer, appui long = modifier.</li>
          <li><b>Photo / vidéo :</b> <b>123 · Plus</b> → « Afficher une photo / vidéo du téléphone », ou <b>Partager → Télécommande intelligente</b> dans la galerie. Pendant l'affichage, touchez <b>Arrêter</b> dans la barre en haut.</li>
          <li><b>Lien YouTube :</b> dans YouTube, <b>Partager → Télécommande intelligente</b> → la vidéo s'ouvre sur la TV.</li>
          <li><b>Raccourci et notification :</b> <b>⋯</b> dans la liste des TV → raccourci Marche/Arrêt sur l'écran d'accueil, télécommande dans les notifications.</li>
          <li><b>Langue :</b> l'appli s'ouvre dans la langue du téléphone ; changez-la dans <b>⚙ Réglages de l'appli → Langue</b>.</li>
        </ul>
      </details>
      <details class="guide-sec" data-g="sorun">
        <summary>🛠 Dépannage</summary>
        <ul>
          <li><b>TV introuvable :</b> le téléphone et la TV sont-ils sur le même réseau ? Le « réseau invité / isolation AP » doit être désactivé sur la box, et le VPN coupé. Ajoutez la TV par adresse IP.</li>
          <li><b>Connexion impossible alors que la TV est allumée :</b> la box a peut-être donné une nouvelle adresse réseau à la TV ; l'appli la recherche et la retrouve seule. Pour l'éviter, attribuez une IP fixe à la TV (réservation DHCP) dans les réglages de la box.</li>
          <li><b>« N'accepte pas la connexion » / « refusée » :</b> activez le réglage de télécommande indiqué dans la section de votre marque et allumez complètement la TV (pas en veille). Si besoin, débranchez la TV pendant 1 minute.</li>
          <li><b>Ne s'allume pas quand elle est éteinte :</b> le réglage « allumage à distance » de votre marque doit être activé, la TV doit être branchée, et vous devez vous être connecté au moins une fois avec l'appli pendant que la TV était allumée.</li>
          <li><b>La connexion tarde après l'allumage :</b> la TV met elle-même 15 à 25 secondes à démarrer ; c'est normal. « Allumage de la TV… » s'affiche en attendant, et les touches pressées sont envoyées dès que la TV est prête.</li>
          <li><b>Le clavier n'écrit pas :</b> un champ de texte système doit être ouvert sur la TV. Le texte ne peut pas être envoyé aux claviers propres des applis (YouTube, Netflix).</li>
          <li><b>Association rompue :</b> dans la liste des TV, <b>⋯ → Réinitialiser l'association</b>, puis reconnectez-vous.</li>
          <li><b>Alerte de sécurité (Play Protect / antivirus) :</b> elle apparaît car l'appli a été installée hors de Google Play. Choisissez « Installer quand même » et ajoutez l'appli aux exceptions de votre antivirus.</li>
          <li><b>Ça ne marche toujours pas :</b> dans la liste des TV, <b>⋯ → Journal de diagnostic → Copier</b> et partagez le journal ; la cause y apparaît.</li>
        </ul>
      </details>`,
};
