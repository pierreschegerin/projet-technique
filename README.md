# Projet Technique 

```ssh-keygen -t ed25519 -C "ton_email@exemple.com"```

```cat ~/.ssh/id_ed25519.pub```

ajouter la clé ssh dans la liste de clé ssh sur github

```git remote set-url origin git@github.com:pierreschegerin/projet-technique.git```



Créez un dossier sur votre pc pour stocker le projet.

Dans un terminal, ajoutez vos identifiants avec : 

```git config --global user.name "nom"```

```git config --global user.email "adressemail"```

Ensuite clonez le projet : ```git clone https://github.com/pierreschegerin/projet-technique``` puis ```cd projet-technique``` 

pour récupérer ce qui a été fait par les autres : ```git pull```

pour enregistrer vos modifications : ```git add .``` puis ```git commit -m "commentaire"```

pour envoyer les modifications que vous avez commit : ```git push``` (essayer de faire aussi un ```git pull``` avant de push pour éviter d'avoir des conflits)

**Consignes** : https://rfp-technique.pages-gitlab.nsigma.fr/consigne/ 

## Explication : 
Le but de ce projet est de réaliser un site de petites annonces inspiré du Bon Coin.

## Membres du groupe :
- Gautier Faure
- Hamza Kaoukabi
- Nicolas Barthelemy
- Pierre Schegerin

## Accès au site (front end uniquement): 
https://pierreschegerin.github.io/projet-technique/projet/index.html


## Infos nécessaires pour utiliser la partie Back-End : 
