const baseUrl = "https://api.edamam.com/api/recipes/v2?type=public&q=";
const apikey = "5b6709e6cc166d0aaca36c49de8dd643";
const app_id = "74d066af";
const userId = "RethikaReddy";

const form = document.getElementById('recipeForm');
const searchInput = document.getElementById('searchInput');
const recipesContainer = document.getElementById('recipesContainer');
const recipeDetails = document.getElementById('recipeDetails');

let currentRecipes = [];
let boughtRecipes = JSON.parse(localStorage.getItem("boughtRecipes") || "[]");

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (query) await fetchRecipes(query);
});

async function fetchRecipes(query) {
  recipesContainer.innerHTML = '<p>Loading recipes...</p>';
  recipeDetails.style.display = 'none';
  recipesContainer.style.display = 'flex';

  try {
    const response = await fetch(`${baseUrl}${encodeURIComponent(query)}&app_id=${app_id}&app_key=${apikey}`, {
      headers: { "Edamam-Account-User": userId }
    });
    const data = await response.json();
    currentRecipes = data.hits;
    displayRecipes(currentRecipes);
  } catch (error) {
    console.error("Error fetching recipes:", error);
    recipesContainer.innerHTML = '<p>Failed to load recipes.</p>';
  }
}

function displayRecipes(recipes) {
  if (recipes.length === 0) {
    recipesContainer.innerHTML = '<p>No recipes found.</p>';
    return;
  }

  recipesContainer.innerHTML = recipes.map((recipeData, index) => {
    const recipe = recipeData.recipe;
    const recipeId = recipe.uri;
    const isBought = boughtRecipes.includes(recipeId);

    return `
      <div class="recipe-card">
        <img src="${recipe.image}" alt="${recipe.label}">
        <h3>${recipe.label}</h3>
        <p>Calories: ${Math.round(recipe.calories)}</p>
        <button onclick="showRecipeDetails(${index})">View Recipe</button>
        ${
          isBought
            ? `<button disabled>Purchased</button>`
            : `<div id="buy-container-${index}">
                 <button onclick="startBuyProcess(${index})">Buy Recipe</button>
               </div>`
        }
      </div>
    `;
  }).join('');
}

window.showRecipeDetails = function (index) {
  const recipe = currentRecipes[index].recipe;
  recipesContainer.style.display = 'none';
  recipeDetails.style.display = 'block';
  const ingredientsList = recipe.ingredientLines.map(item => `<li>${item}</li>`).join('');
  recipeDetails.innerHTML = `
    <img src="${recipe.image}" alt="${recipe.label}">
    <h2>${recipe.label}</h2>
    <p><strong>Calories:</strong> ${Math.round(recipe.calories)}</p>
    <h3>Ingredients:</h3>
    <ul>${ingredientsList}</ul>
    <a href="${recipe.url}" target="_blank">Full Recipe on Website</a>
    <button class="back-button" onclick="goBack()">Back</button>
  `;
};

window.goBack = function () {
  recipeDetails.style.display = 'none';
  recipesContainer.style.display = 'flex';
};

window.startBuyProcess = function (index) {
  const container = document.getElementById(`buy-container-${index}`);
  container.innerHTML = `<div id="paypal-button-${index}">Loading PayPal...</div>`;

  const recipe = currentRecipes[index].recipe;
  const recipeId = recipe.uri;

  paypal.Buttons({
    createOrder: function (data, actions) {
      return actions.order.create({
        purchase_units: [{
          amount: {
            value: '2.00'
          }
        }]
      });
    },
    onApprove: function (data, actions) {
      return actions.order.capture().then(function (details) {
        alert(`You purchased "${recipe.label}" successfully!`);

        boughtRecipes.push(recipeId);
        localStorage.setItem("boughtRecipes", JSON.stringify(boughtRecipes));

        displayRecipes(currentRecipes);
      });
    },
    onCancel: function () {
      container.innerHTML = `<button onclick="startBuyProcess(${index})">Buy Recipe</button>`;
    },
    onError: function (err) {
      alert("Payment failed. Try again.");
      container.innerHTML = `<button onclick="startBuyProcess(${index})">Buy Recipe</button>`;
    }
  }).render(`#paypal-button-${index}`);
};
