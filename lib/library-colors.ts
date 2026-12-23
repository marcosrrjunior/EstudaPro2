// Stable identity cue: renaming or reordering a folder never changes its tone.
export function folderTone(id:string){
 let hash=0;for(const character of id)hash=(hash*31+character.charCodeAt(0))>>>0;
 return ['blue','violet','teal','amber','rose','indigo'][hash%6];
}
