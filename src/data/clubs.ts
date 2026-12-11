import type { Club } from '../types'
export const CLUBS: Club[] = [
 ['flamengo','Flamengo',1],['palmeiras','Palmeiras',2],['corinthians','Corinthians',3],['atletico-mg','Atlético-MG',4],['vasco','Vasco',5],['fluminense','Fluminense',6],['cruzeiro','Cruzeiro',7],['bahia','Bahia',8],['athletico-pr','Athletico-PR',9],['sao-paulo','São Paulo',10],['botafogo','Botafogo',11],['gremio','Grêmio',12],['internacional','Internacional',13],['santos','Santos',14],['bragantino','Red Bull Bragantino',15],['fortaleza','Fortaleza',16],['vitoria','Vitória',17],['juventude','Juventude',18],['mirassol','Mirassol',19],['coritiba','Coritiba',20],['atletico-go','Atlético-GO',21],['ceara','Ceará',22],['goias','Goiás',23],['chapecoense','Chapecoense',25],['remo','Remo',26],['sport','Sport',27],['america-mg','América-MG',28],['cuiaba','Cuiabá',29],['novorizontino','Novorizontino',30],['vila-nova','Vila Nova',33]
].map(([id,name,rank])=>({id:id as string,name:name as string,rank:rank as number}))
// PROVISÓRIOS: posições configuráveis (não confirmadas em fonte confiável)
CLUBS.push({id:'criciuma',name:'Criciúma',rank:24,provisional:true},{id:'nautico',name:'Náutico',rank:31,provisional:true})
export const byId = (id:string)=>CLUBS.find(c=>c.id===id)!
export const SERIE_B_2027 = ['botafogo','internacional','chapecoense','remo','goias','sport','ceara','criciuma','atletico-go','cuiaba']
export const RELEGATED_2027 = ['botafogo','internacional','chapecoense','remo']
export const SERIE_A_2027 = ['flamengo','palmeiras','corinthians','atletico-mg','vasco','fluminense','cruzeiro','bahia','athletico-pr','sao-paulo','gremio','santos','bragantino','fortaleza','vitoria','juventude','mirassol','coritiba','novorizontino','vila-nova']
