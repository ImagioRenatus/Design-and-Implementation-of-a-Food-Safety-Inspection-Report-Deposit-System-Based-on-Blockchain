const FoodSafetyEvidence = artifacts.require("FoodSafetyEvidence");

module.exports = function (deployer) {
  deployer.deploy(FoodSafetyEvidence);
};
