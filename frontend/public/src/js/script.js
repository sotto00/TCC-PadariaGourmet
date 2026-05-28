let index = 0;
const slides = document.querySelectorAll(".carousel img");

function showSlide(i) {
    slides.forEach(slide => slide.classList.remove("active"));
    slides[i].classList.add("active");
}

function nextSlide() {
    index = (index + 1) % slides.length;
    showSlide(index);
}

function prevSlide() {
    index = (index - 1 + slides.length) % slides.length;
    showSlide(index);
}

setInterval(nextSlide, 3000);

const busca = document.getElementById("busca");
const botao = document.getElementById("btnBuscar");
const produtos = document.querySelectorAll(".card");
const carousel = document.getElementById("carousel");
const servicos = document.getElementById("servicos");
const areaProdutos = document.getElementById("produtos");
const semResultados = document.getElementById("semResultados");

function normalizar(texto) {
    return texto
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function filtrarProdutos() {
    const valorBusca = normalizar(busca.value.trim());
    let quantidadeEncontrada = 0;

    if (valorBusca !== "") {
        carousel.style.display = "none";
        servicos.style.display = "none";
    } else {
        carousel.style.display = "";
        servicos.style.display = "";
    }

    produtos.forEach(produto => {
        const textoProduto = normalizar(produto.innerText);
        const encontrou = textoProduto.includes(valorBusca);

        if (encontrou) {
            produto.style.display = "";
            quantidadeEncontrada++;
        } else {
            produto.style.display = "none";
        }
    });

    semResultados.style.display = quantidadeEncontrada === 0 ? "block" : "none";

    if (valorBusca !== "") {
        areaProdutos.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

botao.addEventListener("click", filtrarProdutos);
busca.addEventListener("input", filtrarProdutos);

busca.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        filtrarProdutos();
    }
});
