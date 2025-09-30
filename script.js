// ----------------------
// Sistema de Login
// ----------------------
const loginForm = document.getElementById("loginForm");
const loginScreen = document.getElementById("loginScreen");
const systemScreen = document.getElementById("systemScreen");
const logoutBtn = document.getElementById("logoutBtn");

loginForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const username = document.getElementById("Nome").value;
  const password = document.getElementById("Senha").value;

  if (username === "admin" && password === "1234") {
    loginScreen.style.display = "none";
    systemScreen.style.display = "flex";
  } else {
    alert("Usuário ou senha inválidos!");
  }
});

logoutBtn.addEventListener("click", () => {
  systemScreen.style.display = "none";
  loginScreen.style.display = "flex";
});

// ----------------------
// Produtos e Histórico
// ----------------------
let produtos = JSON.parse(localStorage.getItem("produtos")) || [];
let historico = JSON.parse(localStorage.getItem("historico")) || [];

const productForm = document.getElementById("productForm");
const previewTable = document.getElementById("previewTable").querySelector("tbody");
const historyTable = document.getElementById("historyTable").querySelector("tbody");
const barcodeInput = document.getElementById("barcode");

// ----------------------
// Controle do leitor
// ----------------------
let leitorAtivo = false;
let statusLeitor;

const toggleLeitorBtn = document.createElement("button");
toggleLeitorBtn.type = "button";
toggleLeitorBtn.innerText = "Ativar Leitor";
barcodeInput.parentElement.appendChild(toggleLeitorBtn);

toggleLeitorBtn.addEventListener("click", () => {
  leitorAtivo = !leitorAtivo;

  if (leitorAtivo) {
    toggleLeitorBtn.innerText = "Desativar Leitor";
    barcodeInput.value = "";
    barcodeInput.focus();
    barcodeInput.style.border = "2px solid green";
    barcodeInput.style.backgroundColor = "#e0ffe0";

    if (!statusLeitor) {
      statusLeitor = document.createElement("p");
      statusLeitor.id = "statusLeitor";
      statusLeitor.style.color = "green";
      statusLeitor.style.fontWeight = "bold";
      statusLeitor.innerText = "Leitor ativo! Escaneie o código.";
      barcodeInput.parentElement.appendChild(statusLeitor);
    }

  } else {
    toggleLeitorBtn.innerText = "Ativar Leitor";
    barcodeInput.style.border = "";
    barcodeInput.style.backgroundColor = "";
    if (statusLeitor) {
      statusLeitor.remove();
      statusLeitor = null;
    }
  }
});

// ----------------------
// Gerar EAN-13 válido
// ----------------------
function gerarEAN13() {
  let base = "";
  for (let i = 0; i < 12; i++) base += Math.floor(Math.random() * 10);

  while (produtos.find(p => p.codigo === base)) {
    base = "";
    for (let i = 0; i < 12; i++) base += Math.floor(Math.random() * 10);
  }

  let somaPar = 0;
  let somaImpar = 0;
  for (let i = 0; i < 12; i++) {
    if ((i + 1) % 2 === 0) somaPar += parseInt(base[i]);
    else somaImpar += parseInt(base[i]);
  }
  let digito = (10 - ((somaImpar + somaPar * 3) % 10)) % 10;
  return base + digito;
}

// ----------------------
// Gerar código alfanumérico (CODE128)
// ----------------------
function gerarCODE128() {
  const caracteres = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let codigo = "";
  for (let i = 0; i < 10; i++) {
    codigo += caracteres.charAt(Math.floor(Math.random() * caracteres.length));
  }
  return codigo;
}

// ----------------------
// Atualizar resumo
// ----------------------
function atualizarResumo() {
  document.getElementById("totalProdutos").innerText = produtos.length;
  document.getElementById("totalVias").innerText = historico.length;
}

// ----------------------
// Renderizar pré-visualização
// ----------------------
function renderPreview() {
  previewTable.innerHTML = "";
  produtos.forEach((p, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${p.codigo}</td>
      <td>${p.nome}</td>
      <td>${p.quantidade}</td>
      <td>${p.observacao || ""}</td>
      <td>${p.tipoLeitor}</td>
      <td><button onclick="removerProduto(${i})">Excluir</button></td>
    `;
    previewTable.appendChild(tr);
  });
}

// ----------------------
// Remover produto
// ----------------------
function removerProduto(index) {
  produtos.splice(index, 1);
  localStorage.setItem("produtos", JSON.stringify(produtos));
  renderPreview();
  atualizarResumo();
}

// ----------------------
// Cadastro de Produto
// ----------------------
productForm.addEventListener("submit", function(e){
  e.preventDefault();
  const nome = document.getElementById("nome").value;
  const quantidade = document.getElementById("quantidade").value;
  const observacao = document.getElementById("observacao").value;
  const tipoLeitor = document.getElementById("tipoLeitor").value;

  let codigo = leitorAtivo && barcodeInput.value ? barcodeInput.value : (tipoLeitor === "EAN13" ? gerarEAN13() : gerarCODE128());

  const novoProduto = { nome, quantidade, observacao, codigo, tipoLeitor };
  produtos.push(novoProduto);
  localStorage.setItem("produtos", JSON.stringify(produtos));

  renderPreview();
  atualizarResumo();
  productForm.reset();

  if (leitorAtivo) {
    leitorAtivo = false;
    toggleLeitorBtn.innerText = "Ativar Leitor";
    barcodeInput.style.border = "";
    barcodeInput.style.backgroundColor = "";
    if (statusLeitor) {
      statusLeitor.remove();
      statusLeitor = null;
    }
  }
});

// ----------------------
// Captura do leitor de código
// ----------------------
barcodeInput.addEventListener("input", () => {
  if (leitorAtivo && barcodeInput.value.length > 0) {
    productForm.dispatchEvent(new Event("submit"));
  }
});

// ----------------------
// Emitir Via
// ----------------------
document.getElementById("emitirVia").addEventListener("click", () => {
  if (produtos.length === 0) {
    alert("Nenhum produto para emitir.");
    return;
  }

  const dataAtual = new Date().toLocaleString("pt-BR");
  const numeroNota = historico.length + 1;

  const novaNota = { numeroNota, data: dataAtual, produtos: [...produtos] };

  historico.push(novaNota);
  localStorage.setItem("historico", JSON.stringify(historico));

  produtos = [];
  localStorage.setItem("produtos", JSON.stringify(produtos));

  renderPreview();
  renderHistorico();
  atualizarResumo();

  alert(`Nota ${numeroNota} emitida com sucesso!`);
});

// ----------------------
// Renderizar histórico
// ----------------------
function renderHistorico() {
  historyTable.innerHTML = "";
  historico.forEach((nota, i) => {
    const tr = document.createElement("tr");
    const produtosTexto = nota.produtos.map(p => `${p.nome} (${p.tipoLeitor})`).join(", ");
    tr.innerHTML = `
      <td>${nota.numeroNota}</td>
      <td>${produtosTexto}</td>
      <td>${nota.data}</td>
      <td>
        <button onclick="imprimirNota(${i})">Imprimir</button>
        <button onclick="removerNota(${i})">Excluir</button>
      </td>
    `;
    historyTable.appendChild(tr);
  });
}

// ----------------------
// Remover nota
// ----------------------
function removerNota(index) {
  historico.splice(index, 1);
  localStorage.setItem("historico", JSON.stringify(historico));
  renderHistorico();
  atualizarResumo();
}

// ----------------------
// Imprimir nota
// ----------------------
function imprimirNota(index) {
  const nota = historico[index];
  let conteudo = `<h2>Nota ${nota.numeroNota}</h2><p>Data: ${nota.data}</p>`;
  nota.produtos.forEach(p => {
    conteudo += `<h3>${p.nome}</h3>
      <p>Qtd: ${p.quantidade}</p>
      <p>Obs: ${p.observacao || ""}</p>
      <p>Código: ${p.codigo}</p>
      <p>Tipo de Leitor: ${p.tipoLeitor}</p>
      <svg id="barcode${p.codigo}"></svg>
      <hr>`;
  });

  const win = window.open("", "", "width=900,height=700");
  win.document.write(`<html><head><title>Nota ${nota.numeroNota}</title></head><body>${conteudo}</body></html>`);
  win.document.close();

  win.onload = () => {
    nota.produtos.forEach(p => {
      JsBarcode(win.document.getElementById(`barcode${p.codigo}`), p.codigo, {
        format: p.tipoLeitor,
        lineColor: "#000",
        width: 3,
        height: 80,
        displayValue: true,
        fontSize: 18,
        margin: 10,
        text: p.codigo
      });
    });
    win.print();
  };
}

// ----------------------
// Gerar Código de Barras
// ----------------------
function gerarCodigo() {
  const valorInput = document.getElementById("generateCode").value.trim();
  let codigo;

  if(valorInput.length === 0) {
    codigo = gerarEAN13();
  } else if(valorInput.length === 13) {
    codigo = valorInput;
  } else {
    codigo = gerarEAN13(); // força gerar 13 dígitos
  }

  JsBarcode("#barcodePreview", codigo, {
    format: "EAN13",
    lineColor: "#000",
    width: 3,
    height: 80,
    displayValue: true,
    fontSize: 18,
    margin: 10,
    text: codigo // mostra o número EAN-13
  });

  document.getElementById("barcodeInfo").innerText = `EAN-13: ${codigo}`;
}

// ----------------------
// Inicialização
// ----------------------
renderPreview();
renderHistorico();
atualizarResumo();
