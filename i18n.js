"use strict";

// ---------------------------------------------------------------------
// Traduções da ContaClick -- Português (predefinição) e Inglês.
// Carregado ANTES do app.js (ver ordem dos <script> no index.html).
//
// Como funciona:
//   - No HTML, cada texto fixo tem um atributo data-i18n / data-i18n-html
//     / data-i18n-alt / data-i18n-aria com a chave. app.js percorre-os em
//     aplicarTraducoesEstaticas().
//   - Os textos que mudam em runtime (título do lote, dicas da câmara,
//     resultado do QR...) chamam t("chave") diretamente no app.js.
//   - Chaves com {algo} são substituídas por t("chave", { algo: valor }).
//
// Acrescentar uma língua nova = mais uma entrada aqui + mais um botão no
// .selector-idioma do index.html. Nada no app.js precisa de mudar.
// ---------------------------------------------------------------------

const TRADUCOES = {
  pt: {
    marca_sub: "Vanessa Branco — Contabilidade e Finanças",

    // --- Início ---
    inicio_titulo: "ContaClick",
    inicio_texto: "O documento tem código QR (fatura, recibo...) ou não (guia da AT, outro papel qualquer)?",
    inicio_titulo_mais: "Adicionar mais um documento",
    inicio_texto_mais: "Já tens {docs} no envio. Este novo tem código QR ou não?",
    doc_singular: "1 documento",
    doc_plural: "{n} documentos",
    btn_com_qr_html: "Com código QR<small>2 fotos: QR + documento</small>",
    btn_sem_qr_html: "Sem código QR<small>1 foto só do documento</small>",
    btn_pdf_html: "📄 PDF já guardado",
    btn_galeria_html: "🖼️ Foto da galeria<small>Já tirada antes</small>",
    badge_ficheiro: "Ficheiro",
    btn_instalar: "📌 Fixar app no ecrã principal",
    btn_ver_historico: "Ver os meus envios",
    historico_titulo: "Os teus envios",
    historico_vazio: "Ainda não enviaste nenhum documento por este link.",
    historico_item_meta: "{tamanho} · {data}",
    historico_toque_ampliar: "Toca para ampliar",
    historico_apagar: "Apagar este envio da lista",
    historico_confirmar_apagar: "Apagar este envio da tua lista? Isto não apaga o que já foi enviado para a contabilidade, só deixa de aparecer aqui.",
    btn_ver_documentos: "Os meus documentos",
    documentos_titulo: "Os teus documentos",
    documentos_vazio: "Ainda não há nenhum documento disponível para ti.",
    documentos_item_meta: "{tamanho} · {data}",
    documentos_descarregar: "Descarregar",
    documentos_apagar: "Apagar este documento da lista",
    documentos_confirmar_apagar: "Apagar este documento da tua lista? Isto não o apaga do lado do escritório, só deixa de aparecer aqui.",
    btn_pedir_documento: "Pedir um documento",
    pedir_doc_titulo: "Pedir um documento",
    pedir_doc_escolher_tipo: "Que documento precisas?",
    pedir_doc_tipo_irs: "Guia de Pagamento de IRS",
    pedir_doc_tipo_iva: "Guia de Pagamento de IVA",
    pedir_doc_tipo_ss: "Guia de Pagamento da Segurança Social",
    pedir_doc_tipo_rcbe: "Certidão RCBE",
    pedir_doc_escolher_entrega: "Como queres receber?",
    pedir_doc_so_contaclick: "Só aqui no ContaClick",
    pedir_doc_contaclick_email: "Aqui e também por email",
    pedir_doc_confirmado: "Pedido recebido — pode demorar alguns minutos a ficar disponível.",
    pedir_doc_erro: "Não foi possível enviar o pedido. Tenta novamente.",
    par_cliente_pergunta: "Para que empresa é este envio?",
    par_cliente_obrigatorio: "Escolhe primeiro para que empresa é este envio.",
    btn_voltar: "« Voltar",
    nota_instalar_ios_html:
      "Para fixares no ecrã principal: toca em <strong>Partilhar</strong> (⬆) e depois em <strong>\"Adicionar ao Ecrã Principal\"</strong>.",

    // --- Câmara ---
    passo_1: "Passo 1 de 2 — Código QR",
    passo_2: "Passo 2 de 2 — Documento completo",
    passo_doc: "Documento",
    dica_qr: "Aproxima bem o telemóvel até o código QR ficar dentro do quadrado.",
    dica_doc: "Afasta-te o suficiente para apanhar o documento completo.",
    cam_abrir: "A abrir câmara...",
    cam_procurar_qr: "A procurar código QR...",
    cam_qr_encontrado: "Código QR encontrado",
    captura_aria: "Tirar foto",

    // --- Revisão ---
    foto_qr_alt: "Código QR fotografado",
    foto_doc_alt: "Documento completo fotografado",
    rotulo_doc_completo: "Documento completo",
    btn_repetir_foto: "↺ Repetir esta foto",
    btn_adicionar_lote: "✓ Adicionar ao envio",
    qr_lido_html: "✓ Código QR lido<small>Ficou bem identificado.</small>",
    qr_nao_lido_html: "⚠ QR não lido<small>Repete a 1ª foto mais perto, ou envia à mesma.</small>",

    // --- Lote ---
    lote_titulo_1: "1 documento pronto",
    lote_titulo_n: "{n} documentos prontos",
    btn_adicionar_outro: "+ Adicionar outro documento",
    enviar_para: "Enviar para:",
    btn_copiar: "Copiar",
    btn_copiado: "Copiado!",
    copiar_aria: "Copiar endereço",
    btn_partilhar: "Enviar tudo »",
    nota_envio: "Ao tocares em \"Enviar tudo\", os documentos são enviados automaticamente para a contabilidade.",
    doc_item: "Documento {n}",
    badge_sem_qr: "Sem código QR",
    badge_qr_ok: "✓ QR lido",
    badge_qr_duvida: "⚠ QR não lido",
    remover_aria: "Remover documento {n}",

    aviso_lote_grande: "Este lote está demasiado grande para enviar automaticamente — remove alguns documentos antes de enviar.",
    btn_cancelar_lote: "Cancelar",
    confirmar_cancelar_lote: "Descartar todos os documentos deste lote? Não fica nada guardado.",

    // --- Envio ---
    preparar: "A preparar...",
    a_enviar: "A enviar...",
    aviso_envio_automatico_falhou:
      "Não consegui enviar automaticamente (sem ligação ou lote grande demais) — segue estes passos para enviar à mão.",
    erro_pdf: "Não consegui juntar as fotos em PDF. Tenta outra vez.",
    share_title: "Documentos",
    share_text: "Documentos para a contabilidade (enviar para {email}).",
    nome_ficheiro: "documento",

    // --- Confirmar envio (depois de partilhar OU de descarregar -- nunca
    // se assume "enviado" sem o cliente confirmar, ver mostrarConfirmar()) ---
    manual_titulo: "Ficheiros descarregados",
    manual_p1_html: "Os <strong>ficheiros</strong> foram descarregados para o telemóvel.",
    manual_p2_html: "Abre o teu email e cria uma <strong>mensagem nova</strong> para o endereço abaixo.",
    manual_p3_html: "Anexa os ficheiros e <strong>envia</strong>.",
    btn_abrir_email: "Abrir o email",
    nota_manual:
      "O botão \"Abrir o email\" só preenche o destinatário e o assunto — os anexos tens de os escolher tu (o telemóvel não deixa anexar sozinho).",
    confirmar_titulo_share: "Confirma o envio",
    confirmar_texto_share:
      "Escolheste o Gmail/Mail com os documentos já anexados. Só fica enviado depois de confirmares/enviares essa mensagem lá.",
    nota_confirmar_share: "Se ainda não enviaste a mensagem, volta atrás — o lote continua intacto.",
    btn_sim_enviei: "Sim, enviei — terminar",
    btn_nao_enviei: "Ainda não — voltar ao lote",
    email_assunto: "Documentos para a contabilidade",
    email_corpo:
      "Boa tarde,\n\nSeguem em anexo os documentos para a contabilidade.\n(Anexa aqui os ficheiros que a ContaClick acabou de descarregar.)\n\nObrigado.",

    // --- Concluído ---
    concluido_titulo: "Documentos enviados",
    concluido_texto: "Obrigado! Os documentos foram enviados para a contabilidade.",
    btn_novo_documento: "Fotografar outro documento",
    btn_terminar: "Terminar",

    // --- Erro ---
    erro_titulo: "Não consegui aceder à câmara",
    erro_texto_inicial:
      "Verifica se deste permissão de câmara a este site nas definições do telemóvel, e tenta outra vez.",
    erro_perm:
      "Precisamos de acesso à câmara para tirar a foto. Verifica as permissões deste site nas definições do telemóvel.",
    erro_sem_camara: "Não encontrei nenhuma câmara neste aparelho.",
    erro_generico: "Não foi possível abrir a câmara. Tenta outra vez.",
    btn_tentar_de_novo: "Tentar de novo",
  },

  en: {
    marca_sub: "Vanessa Branco — Accounting and Finance",

    // --- Start ---
    inicio_titulo: "ContaClick",
    inicio_texto:
      "Does the document have a QR code (invoice, receipt...) or not (tax form, any other paper)?",
    inicio_titulo_mais: "Add another document",
    inicio_texto_mais: "You already have {docs} in the batch. Does this new one have a QR code?",
    doc_singular: "1 document",
    doc_plural: "{n} documents",
    btn_com_qr_html: "With QR code<small>2 photos: QR + document</small>",
    btn_sem_qr_html: "Without QR code<small>1 photo of the document only</small>",
    btn_pdf_html: "📄 Saved PDF",
    btn_galeria_html: "🖼️ Photo from gallery<small>Already taken</small>",
    badge_ficheiro: "File",
    btn_instalar: "📌 Add app to home screen",
    btn_ver_historico: "See my submissions",
    historico_titulo: "Your submissions",
    historico_vazio: "You haven't sent any documents through this link yet.",
    historico_item_meta: "{tamanho} · {data}",
    historico_toque_ampliar: "Tap to zoom",
    historico_apagar: "Remove this submission from the list",
    historico_confirmar_apagar: "Remove this submission from your list? This doesn't delete what was already sent to the office, it just stops showing here.",
    btn_ver_documentos: "My documents",
    btn_pedir_documento: "Request a document",
    pedir_doc_titulo: "Request a document",
    pedir_doc_escolher_tipo: "Which document do you need?",
    pedir_doc_tipo_irs: "Income Tax (IRS) payment slip",
    pedir_doc_tipo_iva: "VAT (IVA) payment slip",
    pedir_doc_tipo_ss: "Social Security payment slip",
    pedir_doc_tipo_rcbe: "RCBE (Beneficial Owner) certificate",
    pedir_doc_escolher_entrega: "How would you like to receive it?",
    pedir_doc_so_contaclick: "Only here in ContaClick",
    pedir_doc_contaclick_email: "Here and also by email",
    pedir_doc_confirmado: "Request received — it may take a few minutes to become available.",
    pedir_doc_erro: "Couldn't send the request. Please try again.",
    documentos_titulo: "Your documents",
    documentos_vazio: "No documents are available for you yet.",
    documentos_item_meta: "{tamanho} · {data}",
    documentos_descarregar: "Download",
    documentos_apagar: "Remove this document from the list",
    documentos_confirmar_apagar: "Remove this document from your list? This doesn't delete it on the office's side, it just stops showing here.",
    par_cliente_pergunta: "Which company is this submission for?",
    par_cliente_obrigatorio: "Choose which company this submission is for first.",
    btn_voltar: "« Back",
    nota_instalar_ios_html:
      "To add it to your home screen: tap <strong>Share</strong> (⬆) then <strong>\"Add to Home Screen\"</strong>.",

    // --- Camera ---
    passo_1: "Step 1 of 2 — QR code",
    passo_2: "Step 2 of 2 — Full document",
    passo_doc: "Document",
    dica_qr: "Move your phone in close until the QR code sits inside the square.",
    dica_doc: "Move back far enough to capture the whole document.",
    cam_abrir: "Opening camera...",
    cam_procurar_qr: "Looking for a QR code...",
    cam_qr_encontrado: "QR code found",
    captura_aria: "Take photo",

    // --- Review ---
    foto_qr_alt: "Photographed QR code",
    foto_doc_alt: "Photographed full document",
    rotulo_doc_completo: "Full document",
    btn_repetir_foto: "↺ Retake this photo",
    btn_adicionar_lote: "✓ Add to the batch",
    qr_lido_html: "✓ QR code read<small>Clearly captured.</small>",
    qr_nao_lido_html: "⚠ QR not read<small>Retake the 1st photo closer, or send it anyway.</small>",

    // --- Batch ---
    lote_titulo_1: "1 document ready",
    lote_titulo_n: "{n} documents ready",
    btn_adicionar_outro: "+ Add another document",
    enviar_para: "Send to:",
    btn_copiar: "Copy",
    btn_copiado: "Copied!",
    copiar_aria: "Copy address",
    btn_partilhar: "Send all »",
    nota_envio: "Tapping \"Send all\" sends the documents automatically to the office.",
    doc_item: "Document {n}",
    badge_sem_qr: "No QR code",
    badge_qr_ok: "✓ QR read",
    badge_qr_duvida: "⚠ QR not read",
    remover_aria: "Remove document {n}",

    aviso_lote_grande: "This batch is too large to send automatically — remove some documents before sending.",
    btn_cancelar_lote: "Cancel",
    confirmar_cancelar_lote: "Discard all documents in this batch? Nothing will be saved.",

    // --- Sending ---
    preparar: "Preparing...",
    a_enviar: "Sending...",
    aviso_envio_automatico_falhou:
      "Couldn't send automatically (no connection or batch too large) — follow these steps to send manually.",
    erro_pdf: "I couldn't combine the photos into a PDF. Please try again.",
    share_title: "Documents",
    share_text: "Documents for the accountant (send to {email}).",
    nome_ficheiro: "document",

    // --- Confirm sending (after sharing OR downloading -- never assumed
    // "sent" without the client confirming, see mostrarConfirmar()) ---
    manual_titulo: "Files downloaded",
    manual_p1_html: "The <strong>files</strong> were downloaded to your phone.",
    manual_p2_html: "Open your email and start a <strong>new message</strong> to the address below.",
    manual_p3_html: "Attach the files and <strong>send</strong>.",
    btn_abrir_email: "Open email",
    nota_manual:
      "The \"Open email\" button only fills in the recipient and subject — you have to pick the attachments yourself (your phone won't attach them automatically).",
    confirmar_titulo_share: "Confirm sending",
    confirmar_texto_share:
      "You picked Gmail/Mail with the documents already attached. It's only sent once you confirm/send that message there.",
    nota_confirmar_share: "If you haven't sent the message yet, go back — the batch is still there.",
    btn_sim_enviei: "Yes, I've sent it — finish",
    btn_nao_enviei: "Not yet — back to the batch",
    email_assunto: "Documents for the accountant",
    email_corpo:
      "Hello,\n\nPlease find attached the documents for the accountant.\n(Attach here the files ContaClick just downloaded.)\n\nThank you.",

    // --- Done ---
    concluido_titulo: "Documents sent",
    concluido_texto: "Thank you! The documents have been sent to the accountant.",
    btn_novo_documento: "Photograph another document",
    btn_terminar: "Finish",

    // --- Error ---
    erro_titulo: "I couldn't access the camera",
    erro_texto_inicial:
      "Check that you've granted camera permission to this site in your phone settings, and try again.",
    erro_perm:
      "We need camera access to take the photo. Check this site's permissions in your phone settings.",
    erro_sem_camara: "I couldn't find a camera on this device.",
    erro_generico: "The camera couldn't be opened. Please try again.",
    btn_tentar_de_novo: "Try again",
  },
};
