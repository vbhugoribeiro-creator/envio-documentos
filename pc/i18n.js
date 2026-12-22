"use strict";

// ---------------------------------------------------------------------
// Traduções da ContaClick PC -- Português (predefinição) e Inglês.
// Mesma mecânica da app do telemóvel (data-i18n* no HTML + t("chave") no
// app.js), mas tabela própria: esta versão é para computador, não tira
// fotos -- o cliente escolhe ficheiros que já tem no PC e envia tudo.
// A escolha de língua é partilhada com a app do telemóvel (mesma chave
// localStorage "contaclick_idioma").
// ---------------------------------------------------------------------

const TRADUCOES = {
  pt: {
    marca_sub: "Vanessa Branco — Contabilidade e Finanças",

    // --- Início ---
    inicio_titulo: "Enviar documentos para a contabilidade",
    inicio_texto:
      "Escolhe os ficheiros do teu computador — faturas, recibos, guias, extratos. Aceita PDF e imagens.",
    drop_linha1: "Arrasta ficheiros para aqui",
    drop_linha2: "ou clica para escolher no computador",
    drop_aria: "Escolher ficheiros",
    btn_instalar: "📌 Instalar no ambiente de trabalho",
    nota_instalar_manual:
      "Para instalar no ambiente de trabalho: no Chrome/Edge, clica no ícone de instalar (⊕ ou uma seta) do lado direito da barra de endereço.",
    btn_ver_historico: "Ver os meus envios",
    historico_titulo: "Os teus envios",
    historico_vazio: "Ainda não enviaste nenhum ficheiro por este link.",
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

    // --- Lote ---
    lote_titulo_1: "1 documento pronto",
    lote_titulo_n: "{n} documentos prontos",
    drop_mais_linha1: "Arrasta mais ficheiros para aqui",
    drop_mais_linha2: "ou clica para escolher",
    drop_mais_aria: "Adicionar mais ficheiros",
    enviar_para: "Enviar para:",
    btn_copiar: "Copiar",
    btn_copiado: "Copiado!",
    copiar_aria: "Copiar endereço",
    btn_enviar: "Enviar tudo »",
    nota_lote: "As imagens são convertidas para PDF; os PDF seguem tal como estão.",
    item_convertido: "imagem convertida para PDF",
    item_pdf: "PDF",
    item_outro: "enviado tal como está",
    remover_aria: "Remover {nome}",
    chk_zip: "Comprimir tudo num único ficheiro .zip antes de enviar",
    nome_zip: "documentos",

    aviso_lote_grande: "Este lote está demasiado grande para enviar automaticamente — remove alguns ficheiros antes de enviar.",
    btn_cancelar_lote: "Cancelar",
    confirmar_cancelar_lote: "Descartar todos os ficheiros deste lote? Não fica nada guardado.",
    aviso_ja_enviado: "⚠ já enviaste um ficheiro com este nome em {data}",
    confirmar_envio_repetido_1: "1 ficheiro deste lote parece já ter sido enviado antes. Enviar mesmo assim?",
    confirmar_envio_repetido_n: "{n} ficheiros deste lote parecem já ter sido enviados antes. Enviar mesmo assim?",

    // --- Envio ---
    a_preparar: "A preparar...",
    a_enviar: "A enviar...",
    a_calcular: "A calcular tamanho...",
    aviso_envio_automatico_falhou:
      "Não consegui enviar automaticamente (sem ligação ou lote grande demais) — segue estes passos para enviar à mão.",
    erro_pdf: "Não consegui preparar um dos ficheiros. Tenta outra vez.",
    share_title: "Documentos para a contabilidade",
    share_text: "Documentos para a contabilidade (enviar para {email}).",

    // --- Confirmar envio (depois de partilhar OU de descarregar -- nunca
    // se assume "enviado" sem o cliente confirmar, ver mostrarConfirmar()) ---
    manual_titulo: "Ficheiros descarregados",
    manual_p1_html: "Os <strong>ficheiros</strong> foram guardados na pasta <strong>Transferências</strong>.",
    manual_p2_html: "Abre o teu email e cria uma <strong>mensagem nova</strong> para o endereço abaixo.",
    manual_p3_html: "Anexa os ficheiros descarregados e <strong>envia</strong>.",
    btn_abrir_email: "Abrir o email",
    nota_manual:
      "O botão \"Abrir o email\" só preenche o destinatário e o assunto — os anexos tens de os arrastar tu (o browser não deixa anexar sozinho).",
    confirmar_titulo_share: "Confirma o envio",
    confirmar_texto_share:
      "Abriste a app de email com os documentos já prontos. Só fica enviado depois de confirmares/enviares essa mensagem lá.",
    nota_confirmar_share: "Se ainda não enviaste a mensagem, volta atrás — o lote continua intacto.",
    btn_sim_enviei: "Sim, enviei — terminar",
    btn_nao_enviei: "Ainda não — voltar ao lote",
    email_assunto: "Documentos para a contabilidade",
    email_corpo:
      "Boa tarde,\n\nSeguem em anexo os documentos para a contabilidade.\n(Anexa aqui os ficheiros que a ContaClick acabou de descarregar.)\n\nObrigado.",

    // --- Concluído ---
    concluido_titulo: "Enviado",
    concluido_texto:
      "Os documentos foram partilhados. Se ainda não escolheste a app de email, os ficheiros continuam prontos.",
    btn_novo: "Enviar mais documentos",
    btn_terminar: "Terminar",
  },

  en: {
    marca_sub: "Vanessa Branco — Accounting and Finance",

    // --- Start ---
    inicio_titulo: "Send documents to the accountant",
    inicio_texto:
      "Choose the files from your computer — invoices, receipts, tax forms, statements. PDF and images accepted.",
    drop_linha1: "Drag files here",
    drop_linha2: "or click to choose from your computer",
    drop_aria: "Choose files",
    btn_instalar: "📌 Install to desktop",
    nota_instalar_manual:
      "To install to your desktop: in Chrome/Edge, click the install icon (⊕ or an arrow) on the right side of the address bar.",
    btn_ver_historico: "See my submissions",
    historico_titulo: "Your submissions",
    historico_vazio: "You haven't sent any files through this link yet.",
    historico_item_meta: "{tamanho} · {data}",
    historico_toque_ampliar: "Tap to zoom",
    historico_apagar: "Remove this submission from the list",
    historico_confirmar_apagar: "Remove this submission from your list? This doesn't delete what was already sent to the office, it just stops showing here.",
    btn_ver_documentos: "My documents",
    documentos_titulo: "Your documents",
    documentos_vazio: "No documents are available for you yet.",
    documentos_item_meta: "{tamanho} · {data}",
    documentos_descarregar: "Download",
    documentos_apagar: "Remove this document from the list",
    documentos_confirmar_apagar: "Remove this document from your list? This doesn't delete it on the office's side, it just stops showing here.",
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
    par_cliente_pergunta: "Which company is this submission for?",
    par_cliente_obrigatorio: "Choose which company this submission is for first.",
    btn_voltar: "« Back",

    // --- Batch ---
    lote_titulo_1: "1 document ready",
    lote_titulo_n: "{n} documents ready",
    drop_mais_linha1: "Drag more files here",
    drop_mais_linha2: "or click to choose",
    drop_mais_aria: "Add more files",
    enviar_para: "Send to:",
    btn_copiar: "Copy",
    btn_copiado: "Copied!",
    copiar_aria: "Copy address",
    btn_enviar: "Send all »",
    nota_lote: "Images are converted to PDF; PDFs are sent as they are.",
    item_convertido: "image converted to PDF",
    item_pdf: "PDF",
    item_outro: "sent as it is",
    remover_aria: "Remove {nome}",
    chk_zip: "Compress everything into one .zip file before sending",
    nome_zip: "documents",

    aviso_lote_grande: "This batch is too large to send automatically — remove some files before sending.",
    btn_cancelar_lote: "Cancel",
    confirmar_cancelar_lote: "Discard all files in this batch? Nothing will be saved.",
    aviso_ja_enviado: "⚠ you already sent a file with this name on {data}",
    confirmar_envio_repetido_1: "1 file in this batch looks like it was already sent before. Send it anyway?",
    confirmar_envio_repetido_n: "{n} files in this batch look like they were already sent before. Send them anyway?",

    // --- Sending ---
    a_preparar: "Preparing...",
    a_enviar: "Sending...",
    a_calcular: "Calculating size...",
    aviso_envio_automatico_falhou:
      "Couldn't send automatically (no connection or batch too large) — follow these steps to send manually.",
    erro_pdf: "I couldn't prepare one of the files. Please try again.",
    share_title: "Documents for the accountant",
    share_text: "Documents for the accountant (send to {email}).",

    // --- Confirm sending (after sharing OR downloading -- never assumed
    // "sent" without the client confirming, see mostrarConfirmar()) ---
    manual_titulo: "Files downloaded",
    manual_p1_html: "The <strong>files</strong> were saved to your <strong>Downloads</strong> folder.",
    manual_p2_html: "Open your email and start a <strong>new message</strong> to the address below.",
    manual_p3_html: "Attach the downloaded files and <strong>send</strong>.",
    btn_abrir_email: "Open email",
    nota_manual:
      "The \"Open email\" button only fills in the recipient and subject — you have to drag the attachments in yourself (the browser won't attach them automatically).",
    confirmar_titulo_share: "Confirm sending",
    confirmar_texto_share:
      "You opened your email app with the documents ready to go. It's only sent once you confirm/send that message there.",
    nota_confirmar_share: "If you haven't sent the message yet, go back — the batch is still there.",
    btn_sim_enviei: "Yes, I've sent it — finish",
    btn_nao_enviei: "Not yet — back to the batch",
    email_assunto: "Documents for the accountant",
    email_corpo:
      "Hello,\n\nPlease find attached the documents for the accountant.\n(Attach here the files ContaClick just downloaded.)\n\nThank you.",

    // --- Done ---
    concluido_titulo: "Sent",
    concluido_texto:
      "The documents have been shared. If you haven't picked your email app yet, the files are still ready.",
    btn_novo: "Send more documents",
    btn_terminar: "Finish",
  },
};
