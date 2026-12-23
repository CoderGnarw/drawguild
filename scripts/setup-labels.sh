#!/usr/bin/env sh
# Creates the labels the community uses. Run once per repository, needs the gh CLI.
set -e
label() { gh label create "$1" --color "$2" --description "$3" --force; }
label "community: talk" 86c5e4 "A question or discussion, shown on the site"
label "community: artwork" 86c5e4 "A drawing, shown on the site"
label "community: lesson" 86c5e4 "A lesson idea, shown on the site"
label "review: reading" ccd3da "An editor is reading this idea"
label "review: changes" bd3127 "The idea needs changes"
label "review: accepted" 246a4a "Accepted, ready to be written"
