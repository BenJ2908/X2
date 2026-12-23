// What people in the street say: the local way, with a translation underneath.
const L={
 flee:[['Noondeju!','Good grief!'],['Help!',''],['Wegwezen!','Let’s get out of here!'],['Bis se gek!','Are you mad!'],['Mam!','Mum!'],['Loup!','Run!']],
 angry:[['Kom hiej, diech!','Come here, you!'],['Dat pik iech neet!','I won’t take that!'],['Wacht mer ins!','Just you wait!'],['Bis se noe hielemaol!','Have you gone completely mad!']],
 grumble:[['Jao, loup mer door.','Yeah, just walk on.'],['Snotneus.','Brat.'],['Iech höb diech gezeen!','I saw you!']],
 cop:[['Politie! Blijf staan!','Police! Stay where you are!'],['Hier komen!','Come here!'],['Sta stil!','Stand still!'],['Laat zien, die handen!','Show me those hands!']],
 pop:[['Alaaf? Neet hei!','Alaaf? We don’t say that here!'],['Vastelaovend!','Carnival!'],['Sjiek!','Lovely!'],['Hiel sjiek is dat!','Now that is lovely!'],['Nog eine!','Another one!']],
 pie:[['Mien jas!','My coat!'],['Kersen!','Cherry!'],['Zunde vaan de vlaai!','What a waste of tart!'],['Abrikoos… lekker.','Apricot… tasty.']],
 hi:[['Haije!','Hi and bye!'],['Hoi!',''],['Moije!','Morning!'],['Sjoen weer, hè?','Nice weather, eh?'],['Kiek oet mèt dee rögkzak.','Mind that backpack.'],['Zuut iech diech neet op de Vriethof?','Didn’t I see you on the Vrijthof?'],['Gank mer door, jong.','Go on through.']],
 wet:[['Wat ’n weer!','What weather!'],['Iech bin zeiknaat.','I am soaked.']],
 buy:[['Vers van vandaag!','Fresh today!'],['Proeven mag!','Have a taste!'],['Drie voor vijf euro!','Three for five euros!']],
 like:[['Lekker!','Tasty!'],['Precies op tijd!','Right on time!'],['Nog werm!','Still warm!'],['Sjiek is miech dat!','That suits me fine!']],
 goon:[['Hee! Wegwezen!','Hey! Get lost!'],['De baas zal dit niet leuk vinden.','The boss won’t like this.'],['Pak ’m!','Get them!']]};
const last={};
/** one line of a kind, not the same twice running */
export function line(k){const l=L[k];if(!l)return null;let i=Math.random()*l.length|0;if(i===last[k])i=(i+1)%l.length;last[k]=i;return l[i];}
