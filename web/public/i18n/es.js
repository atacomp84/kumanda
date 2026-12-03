// Español
window.I18N = window.I18N || {};
I18N.es = {
  name: 'Español',
  locale: 'es-ES',
  ui: {
    'app.name': 'Mando inteligente',
    'close': 'Cerrar', 'cancel': 'Cancelar', 'save': 'Guardar', 'del': 'Eliminar', 'add': 'Añadir', 'ok': 'Aceptar', 'loading': 'Cargando…',
    'aria.device': 'Elegir dispositivo',
    'dev.none': 'Ninguna TV elegida', 'dev.tapToPair': 'Toca para emparejar una TV',
    'st.connected': 'Conectado', 'st.connecting': 'Conectando…', 'st.pairing': 'Esperando emparejamiento', 'st.disconnected': 'Sin conexión — toca',
    'st.error': 'Error', 'st.waking': 'Encendiendo la TV…', 'st.off': 'Apagada', 'st.noServer': 'Sin conexión al servidor', 'st.retrying': 'Reintentando…',
    'err.noServer': 'No hay conexión con el servidor', 'err.timeout': 'Tiempo agotado',
    'aria.power': 'Encendido', 'btn.source': 'Fuente', 'btn.settings': 'Ajustes', 'btn.mute': 'Silencio',
    'aria.mode': 'Modo de control', 'mode.dpad': 'Cruceta', 'mode.swipe': 'Deslizar', 'mode.mouse': 'Ratón',
    'aria.up': 'Arriba', 'aria.down': 'Abajo', 'aria.left': 'Izquierda', 'aria.right': 'Derecha',
    'tp.swipe': 'Desliza = dirección · Toca = OK<br><small>Desliza y mantén = avance rápido</small>',
    'tp.mouse': 'Modo ratón: desliza = puntero · toca = clic<br><small>Desliza con dos dedos = desplazar la página</small>',
    'btn.back': 'Atrás', 'btn.home': 'Inicio', 'btn.menu': 'Menú', 'btn.more': 'Más',
    'aria.volUp': 'Subir volumen', 'aria.volDown': 'Bajar volumen', 'aria.chUp': 'Canal siguiente', 'aria.chDown': 'Canal anterior',
    'aria.rew': 'Retroceder', 'aria.ff': 'Avanzar',
    'vol.label': 'VOL', 'vol.labelN': 'VOL {n}', 'vol.labelMuted': 'MUDO', 'ch.label': 'CANAL',
    'apps.all': 'Todas…', 'apps.scAdd': '＋ Escena', 'app.opening': 'Abriendo {name}…',
    'tv.offPressPower': 'La TV está apagada — pulsa primero encendido',
    'kbd.open': 'Escribir con teclado', 'kbd.title': 'Escribir en la TV', 'kbd.ph': 'Escribe aquí; las letras aparecen al instante en el cuadro de texto de la TV.',
    'kbd.clear': 'Borrar', 'kbd.paste': 'Pegar', 'kbd.mic': 'Dictado por voz', 'kbd.send': 'Enviar ↵',
    'sync.live': 'En directo', 'sync.sending': 'Enviando…', 'sync.error': 'Error', 'kbd.sent': 'Enviado ✓',
    'kbd.focusOk': 'Hay un campo de texto abierto en la TV ✓ — lo que escribas va ahí.',
    'kbd.focusNone': 'No se detecta ningún campo de texto del sistema en la TV. Selecciona un cuadro de texto en la TV. Apps como YouTube y Netflix usan su propio teclado, así que el texto no les llega.',
    'kbd.noReg': 'La TV no respondió al registro del teclado remoto. Envía el registro de diagnóstico.',
    'kbd.pasteFail': 'No se pudo leer el portapapeles — mantén pulsado para pegar', 'mic.none': 'Este móvil no tiene reconocimiento de voz',
    'dev.title': 'Televisores', 'dev.saved': 'Guardadas', 'dev.selected': 'Elegida', 'dev.connect': 'Conectar', 'dev.select': 'Elegir',
    'dev.scan': 'Buscar TV', 'dev.scanAgain': 'Buscar de nuevo', 'dev.searching': 'Buscando…', 'dev.found': 'Encontradas en la red', 'dev.pair': 'Emparejar',
    'dev.noneNew': 'No se encontró ninguna TV nueva.', 'dev.noneFound': 'No se encontró ninguna TV. ¿Está encendida y en la misma red Wi-Fi? También puedes añadirla por dirección IP.',
    'dev.manual': 'Añadir por dirección IP', 'dev.addPair': 'Añadir y emparejar', 'dev.guide': '📘 Guía de configuración', 'dev.appSettings': '⚙ Ajustes de la app',
    'type.auto': 'Detectar automáticamente', 'type.samsung': 'Samsung (Tizen)', 'type.lg': 'LG (webOS)', 'type.androidtv': 'Android TV / Google TV',
    'type.roku': 'Roku', 'type.sony': 'Sony Bravia (control IP)', 'type.philips': 'Philips (JointSpace)',
    'pair.connecting': 'Conectando…', 'pair.confirmTitle': 'Confirma en la TV', 'pair.pskTitle': 'Introduce la clave', 'pair.pinTitle': 'Introduce el código',
    'pair.defaultMsg': 'Contactando con la TV. Comprueba que esté encendida y en la misma red.',
    'pair.confirm': 'Confirmar', 'pair.help': 'Ayuda', 'pair.verifying': 'Verificando…', 'pair.connected': 'Conectado ✓', 'pair.error': 'Error de conexión',
    'more.title': 'Números y más teclas', 'key.info': 'Info', 'key.guide': 'Guía', 'key.prev': 'Anterior', 'key.stop': 'Detener',
    'key.next': 'Siguiente', 'key.exit': 'Salir', 'key.home': 'Inicio', 'key.back': 'Atrás', 'key.playPause': 'Reproducir/Pausa', 'key.mute': 'Silencio',
    'aria.red': 'Rojo', 'aria.green': 'Verde', 'aria.yellow': 'Amarillo', 'aria.blue': 'Azul',
    'cast.btn': 'Mostrar foto / vídeo del móvil', 'cast.sending': 'Enviando a la TV…', 'cast.opened': 'Abierto en la TV: {name}',
    'cast.showing': 'Mostrando en la TV', 'cast.stop': 'Detener', 'cast.stopped': 'Ya no se muestra', 'share.opening': 'Abriendo en la TV ✓',
    'timer.title': 'Temporizador de apagado', 'timer.info': 'La TV se apaga sola cuando acaba el tiempo.',
    'timer.infoActive': '{name} se apagará a las {time} (quedan {left})', 'timer.infoFade': '; el volumen bajará suavemente en los últimos minutos',
    'unit.min': 'min', 'unit.hour': 'horas', 'unit.oneHalf': '1,5', 'time.m': '{m}min', 'time.h': '{h}h', 'time.hm': '{h}h {m}min',
    'timer.customPh': 'Tiempo personalizado (minutos)', 'timer.set': 'Fijar', 'timer.fade': 'Bajar el volumen suavemente en los últimos 5 minutos antes de apagar',
    'timer.cancel': 'Cancelar temporizador', 'timer.setFlash': 'Se apaga en {left}', 'timer.badMin': 'Introduce un tiempo entre 1 y 720 minutos',
    'timer.cancelled': 'Temporizador cancelado', 'timer.fired': 'Temporizador: TV apagada',
    'sched.title': 'Programación diaria', 'sched.on': 'Encender', 'sched.off': 'Apagar', 'sched.daily': 'Todos los días', 'sched.enabled': 'Activada',
    'sched.noteOn': '"Encender" requiere activar en la TV el encendido por red (LG: Configuración → General → Encender TV móvil).',
    'sched.noteWifi': 'A la hora fijada, el móvil debe estar en la misma red Wi-Fi que la TV. Si el móvil está en reposo, puede retrasarse unos minutos.',
    'vol.title': 'Volumen', 'vol.mute': 'Silenciar', 'vol.unmute': 'Activar sonido',
    'src.title': 'Fuentes y apps', 'src.inputs': 'Fuentes', 'src.apps': 'Apps', 'src.filterPh': 'Buscar apps…',
    'src.noMatch': 'Ninguna app coincide.', 'src.noList': 'No se pudo obtener la lista de apps.', 'src.selected': 'Elegido: {name}',
    'ch.title': 'Canales', 'ch.filterPh': 'Nombre o número de canal…', 'ch.name': 'Canal {n}', 'ch.fav': 'Favorito',
    'ch.none': 'No se encontraron canales. La lista solo incluye los canales de antena/satélite propios de la TV.',
    'sc.title': 'Escena', 'sc.name': 'Nombre', 'sc.namePh': 'Modo cine',
    'sc.t.on': 'Encender TV', 'sc.t.app': 'Abrir app', 'sc.t.volume': 'Fijar volumen', 'sc.t.input': 'Cambiar fuente', 'sc.t.key': 'Pulsar tecla',
    'sc.t.wait': 'Esperar (segundos)', 'sc.t.off': 'Apagar TV',
    'sc.l.on': 'Encender TV', 'sc.l.off': 'Apagar TV', 'sc.l.app': 'App: {v}', 'sc.l.input': 'Fuente: {v}', 'sc.l.key': 'Tecla: {v}',
    'sc.l.volume': 'Volumen: {v}', 'sc.l.wait': 'Esperar: {v} s',
    'sc.stepAdd': 'Añadir paso', 'sc.saveRun': 'Guardar y ejecutar', 'sc.pin': 'Añadir a la pantalla de inicio', 'sc.noSteps': 'Aún no hay pasos. Añádelos abajo; se ejecutan en orden.',
    'sc.needName': 'Ponle un nombre a la escena', 'sc.needStep': 'Añade al menos un paso', 'sc.needValue': 'Elige un valor para este paso',
    'sc.noInput': 'Sin fuentes', 'sc.running': 'Ejecutando {name}…', 'sc.done': 'Hecho: {name} ✓', 'sc.saved': 'Escena guardada ✓',
    'sc.confirmDel': '¿Eliminar esta escena?', 'pin.sent': 'Solicitud de acceso directo enviada', 'pin.unsupported': 'Tu pantalla de inicio no permite añadir accesos directos',
    'shortcut.toggle': 'TV Encender/Apagar',
    'edit.title': 'Ajustes del dispositivo', 'edit.mac': 'Dirección MAC', 'edit.macNote': '(para encender la TV cuando está apagada)', 'edit.unpair': 'Restablecer emparejamiento',
    'edit.notif': 'Mostrar el mando en el panel de notificaciones', 'edit.pin': 'Añadir acceso directo "Encender/Apagar" a la pantalla de inicio', 'edit.saved': 'Guardado ✓',
    'edit.unpaired': 'Emparejamiento restablecido. La TV volverá a pedir confirmación al reconectar.', 'edit.confirmDel': '¿Eliminar esta TV?',
    'diag.title': 'Registro de diagnóstico', 'diag.note': 'Ábrelo justo después de que ocurra el problema y envía una captura de pantalla o el texto copiado.',
    'diag.refresh': 'Actualizar', 'diag.copy': 'Copiar', 'diag.empty': '(el registro está vacío)', 'diag.copied': 'Copiado ✓', 'diag.copyFail': 'No se pudo copiar; mantén pulsado el texto para seleccionarlo',
    'set.title': 'Ajustes de la app', 'set.lang': 'Idioma', 'set.langAuto': 'Idioma del móvil ({lang})', 'set.awake': 'Mantener la pantalla encendida',
    'set.aw0': 'No (ajuste del móvil)', 'set.aw1': 'Apagar 1 minuto después del último toque', 'set.aw3': 'Apagar 3 minutos después del último toque (recomendado)',
    'set.aw10': 'Apagar 10 minutos después del último toque', 'set.awAlways': 'Siempre encendida con la app abierta',
    'set.volKeys': 'Los botones de volumen del móvil cambian el volumen de la TV', 'set.haptics': 'Vibrar al pulsar teclas',
    'guide.title': 'Guía de configuración',
  },
  native: [
    [`Philips TV yanıt verdi ama kumanda arayüzü (JointSpace) bulunamadı.`, `La TV Philips respondió, pero no se encontró su interfaz de control remoto (JointSpace).`],
    [`WebSocket el sıkışması başarısız`, `Falló el protocolo de enlace WebSocket`],
    [`TV eşleştirmeyi kesti (%s). TV'de "Android TV Remote Service" uygulaması eski olabilir; Philips ise bu TV'yi "Philips (JointSpace)" türüyle ekleyin.`, `La TV interrumpió el emparejamiento (%s). Puede que la app "Android TV Remote Service" de la TV esté desactualizada; si es Philips, añade esta TV con el tipo "Philips (JointSpace)".`],
    [`TV eşleşmeyi tanımıyor. Tekrar bağlanınca yeni kod istenecek.`, `La TV ya no reconoce el emparejamiento. Se pedirá un código nuevo al volver a conectar.`],
    [`Android TV kumanda servisi kapalı (6467). TV açık mı? TV'de "Android TV Remote Service" yüklü ve güncel olmalı. Philips ise "Philips (JointSpace)" türünü deneyin.`, `El servicio de mando de Android TV está cerrado (6467). ¿Está la TV encendida? "Android TV Remote Service" debe estar instalado y actualizado en la TV. Si es Philips, prueba el tipo "Philips (JointSpace)".`],
    [`Android TV'ye bağlanılamadı (6467): %s`, `No se pudo conectar con la Android TV (6467): %s`],
    [`Kod hatalı`, `Código incorrecto`],
    [`TV eşleştirmeyi reddetti (%s)`, `La TV rechazó el emparejamiento (%s)`],
    [`TV ekranında görünen 6 haneli kodu girin.`, `Introduce el código de 6 caracteres que aparece en la TV.`],
    [`Kod girilmedi (zaman aşımı)`, `No se introdujo ningún código (tiempo agotado)`],
    [`Şu an kod beklenmiyor`, `Ahora no se espera ningún código`],
    [`Kod hatalı, TV'deki kodu tekrar girin`, `Código incorrecto, vuelve a introducir el código de la TV`],
    [`Android TV yanıt vermedi`, `La Android TV no respondió`],
    [`TV bağlı değil`, `TV no conectada`],
    [`Bilinmeyen tuş: %s`, `Tecla desconocida: %s`],
    [`Cihaz bulunamadı`, `Dispositivo no encontrado`],
    [`Desteklenmeyen tür: %s`, `Tipo no compatible: %s`],
    [`Bilinmeyen komut: %s`, `Comando desconocido: %s`],
    [`TV açılmadı veya bağlanılamadı`, `La TV no se encendió o no se pudo conectar`],
    [`IP adresi gerekli`, `Se necesita la dirección IP`],
    [`TV türü algılanamadı. Türü elle seçin.`, `No se pudo detectar el tipo de TV. Elige el tipo manualmente.`],
    [`TV medyayı reddetti (%s)`, `La TV rechazó el contenido (%s)`],
    [`TV'ye %s adresinde ulaşılamıyor. TV kapalı olabilir ya da ağ adresi değişmiş olabilir; uygulama TV'yi ağda arıyor…`, `No se puede acceder a la TV en %s. Puede que esté apagada o que haya cambiado su dirección de red; la app la está buscando en la red…`],
    [`Bu TV PIN istemiyor`, `Esta TV no pide PIN`],
    [`Bu uygulama TV'de bulunamadı`, `Esta app no se encontró en la TV`],
    [`TV uygulamayı açmadı (DIAL %s)`, `La TV no abrió la app (DIAL %s)`],
    [`Bu TV için uygulama başlatma desteklenmiyor`, `Esta TV no permite abrir apps`],
    [`Bu TV ses seviyesini bildirmiyor`, `Esta TV no informa de su volumen`],
    [`Bu TV'de ses seviyesi doğrudan ayarlanamıyor`, `En esta TV no se puede fijar el volumen directamente`],
    [`Bu TV'de kaynak listesi desteklenmiyor`, `Esta TV no admite la lista de fuentes`],
    [`Bu TV'de kanal listesi desteklenmiyor`, `Esta TV no admite la lista de canales`],
    [`Bu TV'ye bağlantı gönderilemiyor`, `No se pueden enviar enlaces a esta TV`],
    [`Bu TV ağdan medya oynatmayı (DLNA) desteklemiyor ya da bu özellik TV'de kapalı.`, `Esta TV no admite la reproducción de contenido por red (DLNA), o la función está desactivada en la TV.`],
    [`TV'nin MAC adresi bilinmiyor. TV açıkken uygulamayla bir kez bağlanın ya da TV'de Ayarlar → Genel → Bu TV hakkında bölümündeki MAC adresini cihaz ayarlarına (⋯) girin.`, `Se desconoce la dirección MAC de la TV. Conéctate una vez con la app mientras la TV está encendida, o introduce en los ajustes del dispositivo (⋯) la dirección MAC que aparece en la TV en Configuración → General → Información de la TV.`],
    [`Geçersiz MAC adresi: %s`, `Dirección MAC no válida: %s`],
    [`Geçersiz MAC adresi`, `Dirección MAC no válida`],
    [`Önce bir TV seçin`, `Elige primero una TV`],
    [`Yalnızca fotoğraf ve video gönderilebilir`, `Solo se pueden enviar fotos y vídeos`],
    [`Dosya seçici açılamadı`, `No se pudo abrir el selector de archivos`],
    [`Telefonun ağ adresi bulunamadı`, `No se encontró la dirección de red del móvil`],
    [`LG eşleştirme hatası: %s`, `Error de emparejamiento LG: %s`],
    [`LG TV kumanda bağlantısını kabul etmiyor. TV'de şunu açın: Ayarlar → Ağ → "LG Connect Apps" = Açık (yeni modellerde: Ayarlar → Genel → Cihazlar → "Mobil TV Açık" / harici cihaz bağlantısı). TV tamamen açık olmalı.`, `La TV LG no acepta la conexión del mando. En la TV, activa: Configuración → Red → "LG Connect Apps" = Activado (en modelos nuevos: Configuración → General → Dispositivos → "Encender TV móvil" / conexión de dispositivos externos). La TV debe estar completamente encendida.`],
    [`LG TV'ye bağlanılamadı — %s`, `No se pudo conectar con la TV LG — %s`],
    [`TV ekranındaki bağlantı isteğini "Kabul Et" ile onaylayın.`, `Confirma la solicitud de conexión en la pantalla de la TV con "Aceptar".`],
    [`Eşleştirme zaman aşımı`, `Tiempo de emparejamiento agotado`],
    [`TV yanıt vermedi`, `La TV no respondió`],
    [`TV bu komuta izin vermiyor (%s). Cihaz ayarlarından eşleşmeyi sıfırlayıp tekrar eşleştirin.`, `La TV no permite este comando (%s). Restablece el emparejamiento en los ajustes del dispositivo y vuelve a emparejar.`],
    [`İmleç bağlantısı yok`, `Sin conexión del puntero`],
    [`Tuş gönderilemedi`, `No se pudo enviar la tecla`],
    [`Philips eşleşmesi geçersiz. Cihaz ayarlarından eşleşmeyi sıfırlayın.`, `El emparejamiento con Philips no es válido. Restablécelo en los ajustes del dispositivo.`],
    [`Philips hata %s`, `Error de Philips %s`],
    [`Philips TV'ye ulaşılamadı (1925/1926). TV açık mı? Eski modellerde TV'de JointSpace'i açmak gerekebilir.`, `No se pudo acceder a la TV Philips (1925/1926). ¿Está encendida? En modelos antiguos puede ser necesario activar JointSpace en la TV.`],
    [`Philips eşleştirme isteği reddedildi (%s)`, `Se rechazó la solicitud de emparejamiento de Philips (%s)`],
    [`TV ekranında görünen 4 haneli PIN'i girin.`, `Introduce el PIN de 4 dígitos que aparece en la TV.`],
    [`PIN girilmedi (zaman aşımı)`, `No se introdujo ningún PIN (tiempo agotado)`],
    [`Şu an PIN beklenmiyor`, `Ahora no se espera ningún PIN`],
    [`PIN kabul edilmedi, TV'deki PIN'i tekrar girin`, `PIN no aceptado, vuelve a introducir el PIN de la TV`],
    [`Uygulama bulunamadı`, `App no encontrada`],
    [`Philips JointSpace yazı göndermeyi desteklemiyor. Klavye için bu TV'yi "Android TV" türüyle de ekleyin.`, `Philips JointSpace no permite enviar texto. Para usar el teclado, añade también esta TV con el tipo "Android TV".`],
    [`Roku'da "Mobil uygulamalarla kontrol" kapalı`, `"Control por aplicaciones móviles" está desactivado en el Roku`],
    [`Roku'ya yalnızca YouTube bağlantısı gönderilebilir`, `A un Roku solo se pueden enviar enlaces de YouTube`],
    [`Samsung TV kumanda bağlantısını kabul etmiyor. TV tamamen açık mı? Ayarlar → Genel → Harici Cihaz Yöneticisi → Cihaz Bağlantı Yöneticisi'nde erişimi açın.`, `La TV Samsung no acepta la conexión del mando. ¿Está completamente encendida? Permite el acceso en Configuración → General → Administrador de dispositivos externos → Administrador de conexión de dispositivos.`],
    [`Samsung TV'ye bağlanılamadı — %s`, `No se pudo conectar con la TV Samsung — %s`],
    [`TV ekranındaki "İzin Ver" istemini onaylayın.`, `Confirma el aviso "Permitir" en la pantalla de la TV.`],
    [`Onay zaman aşımı`, `Tiempo de confirmación agotado`],
    [`Bağlantı kapandı`, `Conexión cerrada`],
    [`TV bağlantıyı reddetti (TV ayarlarından izin verin)`, `La TV rechazó la conexión (permítela en los ajustes de la TV)`],
    [`PSK hatalı`, `PSK incorrecta`],
    [`Sony hata`, `Error de Sony`],
    [`TV'de IP kontrolü için belirlediğiniz Ön Paylaşımlı Anahtarı (PSK) girin.`, `Introduce la clave precompartida (PSK) que configuraste para el control IP en la TV.`],
    [`PSK hatalı, tekrar girin.`, `PSK incorrecta, introdúcela de nuevo.`],
    [`Bu TV'de bu tuş yok`, `Esta TV no tiene esta tecla`],
    [`Geçersiz yanıt`, `Respuesta no válida`],
    [`WebSocket reddedildi: %s`, `WebSocket rechazado: %s`],
    [`Bağlantı kapalı`, `Conexión cerrada`],
    [`Bağlantı koptu`, `Conexión perdida`],
    [`TV açılıyor…`, `Encendiendo la TV…`],
    [`TV açılmadı. TV'de Ayarlar → Genel → Mobil TV Açık ayarı açık mı? (%s)`, `La TV no se encendió. ¿Está activado Configuración → General → Encender TV móvil en la TV? (%s)`],
    [`TV açılmadı. TV'de Ayarlar → Genel → Mobil TV Açık ayarı açık mı?`, `La TV no se encendió. ¿Está activado Configuración → General → Encender TV móvil en la TV?`],
  ],
  frag: [
    ['(şifreli)', '(cifrado)'], ['kapalı (bağlantı reddedildi)', 'cerrado (conexión rechazada)'], ["TV'ye ulaşılamıyor", 'TV inaccesible'],
    ['zaman aşımı', 'tiempo agotado'], ['güvenli bağlantı kurulamadı', 'fallo en la conexión segura'], [', hata ', ', error '],
  ],
  guide: `
      <p class="muted small">Los nombres de los menús de la TV cambian algo según el modelo y el año; busca la opción más parecida.</p>
      <details class="guide-sec" data-g="genel" open>
        <summary>🚀 Inicio rápido (todas las TV)</summary>
        <ol>
          <li><b>Enciende la TV</b> y comprueba que está en la <b>misma red Wi-Fi</b> que el móvil. No uses una red de invitados ni una VPN.</li>
          <li>Abre abajo la sección de la <b>marca de tu TV</b> y activa una vez en la TV el ajuste que se indica.</li>
          <li>En la app, toca el nombre de la TV arriba → <b>Buscar TV</b>. Cuando aparezca tu TV, toca <b>Emparejar</b>.</li>
          <li>Si no se encuentra la TV, usa <b>Añadir por dirección IP</b>. La dirección IP aparece en los ajustes de red de la TV (p. ej. 192.168.1.35).</li>
          <li><b>Acepta el aviso</b> en la pantalla de la TV o escribe en la app el <b>código</b> que aparece en pantalla.</li>
          <li>Tras conectarte una vez con la TV encendida, la app la recuerda. La próxima vez <b>se conecta sola</b> y puede encender la TV (si la TV lo admite). Si cambia la dirección de red de la TV, la app la encuentra sola en la red.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="lg">
        <summary>LG (webOS)</summary>
        <ol>
          <li>Activa la conexión del mando: <span class="path">Configuración → Red → LG Connect Apps → Activado</span><br><small>En modelos nuevos: <span class="path">Configuración → General → Dispositivos → Conexión de dispositivos externos</span></small></li>
          <li>Para encenderla estando apagada: <span class="path">Configuración → General → Encender TV móvil (Encender mediante Wi-Fi) → Activado</span>. Funciona mejor si <span class="path">Inicio rápido+</span> también está activado.</li>
          <li>Emparejamiento: confirma la solicitud en la pantalla de la TV pulsando <b>Aceptar</b> con el mando de la TV.</li>
          <li><b>Teclado:</b> funciona en los campos de texto propios de la TV (ajustes, contraseña Wi-Fi, navegador, búsqueda). Apps como YouTube y Netflix usan su propio teclado, así que el texto no les llega.</li>
          <li>El <b>modo ratón</b> (puntero del Magic Remote) es solo para LG: pestaña <b>Ratón</b> del mando.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="samsung">
        <summary>Samsung (Tizen, 2016 y posteriores)</summary>
        <ol>
          <li>Emparejamiento: en la primera conexión, confirma el aviso <b>Permitir</b> en la pantalla de la TV.</li>
          <li>Si lo rechazaste por error: permite la app en <span class="path">Configuración → General → Administrador de dispositivos externos → Administrador de conexión de dispositivos → Lista de dispositivos</span>.</li>
          <li>Para encenderla estando apagada: <span class="path">Configuración → General → Red → Configuración experta → Encender con móvil → Activado</span></li>
          <li><b>Teclado:</b> con un campo de texto abierto en la TV, todo lo que escribas se envía completo.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="androidtv">
        <summary>Android TV / Google TV (Sony, Philips, TCL, Xiaomi, Hisense, Chromecast…)</summary>
        <ol>
          <li><b>Android TV Remote Service</b> (integrado en Google TV) debe estar actualizado en la TV: Google Play en la TV → Mis aplicaciones → actualizar.</li>
          <li>Emparejamiento: escribe en la app el <b>código de 6 caracteres</b> que aparece en la pantalla de la TV (letras y números).</li>
          <li><b>Teclado:</b> con un campo de texto abierto en la TV, se envía el texto completo (acentos y ñ incluidos). Si no se detecta ningún campo, se escribe letra a letra.</li>
          <li>El encendido estando apagada depende del ajuste de espera en red de la TV. P. ej. Sony: <span class="path">Ajustes → Red → Inicio remoto</span>, Philips: <span class="path">Conexiones inalámbricas y redes → Encender con Wi-Fi (WoWLAN)</span>.</li>
          <li>Si aparece el error "el servicio de mando está cerrado", reinicia la TV y actualiza Remote Service.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="philips">
        <summary>Philips</summary>
        <ol>
          <li>Añade primero una Philips con Android con el tipo <b>Android TV</b> (así funciona el teclado).</li>
          <li>Si no conecta, añádela con el tipo <b>Philips (JointSpace)</b> e introduce el <b>PIN de 4 dígitos</b> que aparece en la TV. Así funcionan las teclas, el encendido, el volumen y las apps; <b>no se puede enviar texto</b>.</li>
          <li>Para encenderla estando apagada: <span class="path">Configuración → Conexiones inalámbricas y redes → Con cable o Wi-Fi → Encender con Wi-Fi (WoWLAN) → Activado</span></li>
          <li><b>Philips sin Android</b> (p. ej. series PFS/PUS, Saphi): no pide PIN, la app se conecta sola. Funcionan teclas, volumen, canales y encendido; apps como YouTube y Netflix se abren con la función «abrir desde el móvil» (DIAL) de la TV; solo se muestran las que la TV permite. <b>Ratón y enviar texto no están disponibles</b> en estas TV (la TV no lo permite por la red).</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="sony">
        <summary>Sony Bravia (control IP)</summary>
        <ol>
          <li>Si tu Bravia usa Android, se recomienda añadirla como <b>Android TV</b> (para el teclado).</li>
          <li>Para el control IP: <span class="path">Ajustes → Red → Configuración de red doméstica → Control IP → Autenticación → Normal y clave precompartida</span></li>
          <li>En el mismo menú, define una <b>clave precompartida</b> (p. ej. 1234) y escríbela en la app al emparejar.</li>
          <li>Para encenderla estando apagada: <span class="path">Ajustes → Red → Inicio remoto → Activado</span></li>
        </ol>
      </details>
      <details class="guide-sec" data-g="roku">
        <summary>Roku (Roku TV, TCL/Hisense Roku, Roku Stick)</summary>
        <ol>
          <li><span class="path">Configuración → Sistema → Configuración avanzada del sistema → Control por aplicaciones móviles → Acceso a la red → Predeterminado</span></li>
          <li>No hace falta emparejar; se conecta en cuanto se encuentra la TV.</li>
          <li><b>Teclado:</b> con un cuadro de búsqueda abierto, se envía el texto completo.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="ozellik">
        <summary>✨ Cómo usar las funciones</summary>
        <ul>
          <li><b>Escribir con teclado:</b> el botón azul de abajo. El texto llega a la TV mientras escribes; <b>Enviar</b> = Intro. El panel se abre solo cuando se abre un campo de texto en la TV. También puedes dictar con el micrófono.</li>
          <li><b>Cruceta · Deslizar · Ratón:</b> las pestañas encima de las flechas. En Deslizar, desliza el dedo; toca para OK.</li>
          <li><b>Volumen y canales:</b> toca <b>VOL</b> en el centro → barra de volumen. <b>CANAL</b> → lista de canales y favoritos (los canales propios de la TV).</li>
          <li>Los <b>botones de volumen del móvil</b> cambian el volumen de la TV (se puede desactivar en Ajustes de la app).</li>
          <li><b>Fuente:</b> entradas HDMI y todas las apps instaladas en la TV.</li>
          <li><b>Temporizador</b> (reloj arriba a la derecha): apagar tras un tiempo (el volumen baja suavemente en los últimos 5 minutos) y encender/apagar a una hora fija cada día.</li>
          <li><b>Escena:</b> <b>＋ Escena</b> en la fila de apps. P. ej. "Modo cine": encender TV → Netflix → volumen 20. Tocar = ejecutar, mantener pulsado = editar.</li>
          <li><b>Foto / vídeo:</b> <b>123 · Más</b> → "Mostrar foto / vídeo del móvil", o <b>Compartir → Mando inteligente</b> en la galería. Mientras se muestra, toca <b>Detener</b> en la barra de arriba.</li>
          <li><b>Enlace de YouTube:</b> en YouTube, <b>Compartir → Mando inteligente</b> → el vídeo se abre en la TV.</li>
          <li><b>Acceso directo y notificación:</b> <b>⋯</b> en la lista de TV → acceso directo Encender/Apagar en la pantalla de inicio, mando en el panel de notificaciones.</li>
          <li><b>Idioma:</b> la app se abre en el idioma del móvil; cámbialo en <b>⚙ Ajustes de la app → Idioma</b>.</li>
        </ul>
      </details>
      <details class="guide-sec" data-g="sorun">
        <summary>🛠 Solución de problemas</summary>
        <ul>
          <li><b>No se encuentra la TV:</b> ¿están el móvil y la TV en la misma red? En el router, la "red de invitados / aislamiento de AP" debe estar desactivada, y la VPN también. Añade la TV por dirección IP.</li>
          <li><b>No conecta aunque la TV está encendida:</b> puede que el router haya dado a la TV una nueva dirección de red; la app busca la TV y la encuentra sola. Para evitarlo, asigna a la TV una IP fija (reserva DHCP) en los ajustes del router.</li>
          <li><b>"No acepta la conexión" / "rechazada":</b> activa el ajuste del mando en la sección de tu marca y enciende la TV del todo (no en espera). Si hace falta, desenchufa la TV durante 1 minuto.</li>
          <li><b>No se enciende estando apagada:</b> el ajuste de "encendido remoto" de tu marca debe estar activado, la TV debe estar enchufada y debes haberte conectado con la app al menos una vez con la TV encendida.</li>
          <li><b>Tarda en conectar tras encenderla:</b> la propia TV necesita 15–25 segundos para arrancar; es normal. Mientras tanto se muestra "Encendiendo la TV…", y las teclas que pulses se envían cuando la TV esté lista.</li>
          <li><b>El teclado no escribe:</b> debe haber un campo de texto del sistema abierto en la TV. No se puede enviar texto a los teclados en pantalla propios de las apps (YouTube, Netflix).</li>
          <li><b>Emparejamiento roto:</b> en la lista de TV, <b>⋯ → Restablecer emparejamiento</b> y vuelve a conectar.</li>
          <li><b>Aviso de seguridad (Play Protect / antivirus):</b> aparece porque la app se instaló fuera de Google Play. Elige "Instalar de todos modos" y añade la app a las excepciones del antivirus.</li>
          <li><b>Sigue sin funcionar:</b> en la lista de TV, <b>⋯ → Registro de diagnóstico → Copiar</b> y comparte el registro; ahí se ve la causa.</li>
        </ul>
      </details>`,
};
