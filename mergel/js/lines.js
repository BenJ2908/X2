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
 campus:[['Is this slide in the exam?',''],['Group eleven? That is upstairs.',''],['Ich hab nur drei Stunden geschlafen.','I slept three hours.'],['Heb jij de samenvatting?','Have you got the summary?'],['Supply went down. My mood followed.',''],['You read it, I nod. That is teamwork.',''],['Waar is E1.21?','Where is E1.21?'],['I will start tomorrow.',''],['The coffee machine knows my name.',''],['Geis te mèt nao de Vriethof?','Coming along to the Vrijthof?'],['The deadline is midnight. Which midnight?',''],['Wer schreibt eigentlich die Einleitung?','Who is writing the introduction, by the way?']],
 lecture:[['So: who pays for free coffee?',''],['Price goes up, demand goes down. Usually.',''],['This curve is not bent by accident.',''],['You may ask questions. Please ask questions.',''],['Money is a promise with a picture on it.',''],['A normal person sees a queue. We see a price that is too low.',''],['No, this will not be on a T-shirt. Yes, it will be in the exam.','']],
 canteen:[['Twee kroketten, graag.','Two croquettes, please.'],['Smakelijk!','Enjoy your meal!'],['Guten Appetit!','Enjoy your meal!'],['Is the soup vegan? Is the spoon?',''],['Somebody took my tray.',''],['This is my third lunch.',''],['Is that seat free?','']],
 pub:[['Proost!','Cheers!'],['Walls a metre thick. Nobody hears us sing.',''],['One drink. I said that two hours ago.',''],['Santé!','Cheers!'],['Nog ein!','One more!'],['Spin the wheel! Spin the wheel!','']],
 study:[['Psst.',''],['Sst! Studeren.','Shh! Studying.'],['Page four hundred. Of six hundred.','']],
 desk:[['Goeiedag! Kan ik helpen?','Good day! Can I help?'],['Looking for a room? Everybody is.',''],['Good morning! Or afternoon. I have no window.','']],
 cook:[['Smakelijk!','Enjoy your meal!'],['Kroket of soep?','Croquette or soup?'],['Next, please!','']],
 bar:[['Wat mag het zijn?','What can I get you?'],['The wheel decides, not me.',''],['Zèk mer!','Just say it!']],
 duck:[['Hey! We have an exam!',''],['Wegwezen!','Let’s get out of here!'],['Not in here!',''],['Raus hier!','Out of here!']],
 chat:[['This was a Jesuit house once. Now we do penance in spreadsheets.',''],['The first students came in 1974. Fifty of them. Imagine: no queue.',''],['Five hundred seats in the big hall. The good ones are by the aisle.',''],['They kept gunpowder in the Kruithuis. Now it is bitterballen. Also hot.',''],['A tutorial is a dozen people and a problem. You cannot hide.',''],['Lost? Reception knows every room in the building.',''],['The lift is next to reception. The stairs are faster.',''],['Have you seen the stained glass? Upstairs, by the old front door.',''],['I study economics. My bank account studies gravity.',''],['Somebody keeps playing the same waltz on the old piano.',''],['Do not look at the ticker in the computer room. It notices.',''],['Try the wheel in the Kruithuis. Once.',''],['The dining hall is upstairs. Follow the smell, then the noise.',''],['There is a quiz in the lecture hall. They pay for right answers!',''],['Ik zoek mijn groepje al sinds dinsdag.','I have been looking for my group since Tuesday.'],['You can walk out to the garden from the dining hall.','']],
 goon:[['Hee! Wegwezen!','Hey! Get lost!'],['De baas zal dit niet leuk vinden.','The boss won’t like this.'],['Pak ’m!','Get them!']]};
const last={};
/** one line of a kind, not the same twice running */
export function line(k){const l=L[k];if(!l)return null;let i=Math.random()*l.length|0;if(i===last[k])i=(i+1)%l.length;last[k]=i;return l[i];}
