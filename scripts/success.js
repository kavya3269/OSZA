let orderId = localStorage.getItem("orderId");

document.querySelector(".order-id").innerHTML = orderId;

let button = document.querySelector(".continue-shopping");

button.addEventListener("click", () => {

    window.location.href = "index.html";

});