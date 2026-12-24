/* Sample shop. index.html uses this as the starting menu, and share links store
   only what differs from it. So: never edit these entries after launch.
   To publish a new permanent menu, replace menu-today.json instead. */
const row=(id,name,te,price,unit,kind,veg,spice,rating,feeds,when,look,level=3)=>
  ({id,name,te,price,unit,kind,veg,spice,rating,eg:true,feeds,level,on:true,when,look,img:''});
const SAMPLE={
  sample:true,
  shop:{name:'Curry Pot',te:'కర్రీ పాట్',tagline:'Cook the rice at home. We have the curries.',phone:'918106799883',address:'',fssai:''},
  special:'gutti',
  slots:{m:'7:30 AM, 8:00 AM, 8:30 AM, 9:00 AM, 9:30 AM',l:'12:00 PM, 12:30 PM, 1:00 PM, 1:30 PM, 2:00 PM',d:'7:00 PM, 7:30 PM, 8:00 PM, 8:30 PM, 9:00 PM'},
  items:[
    row('idly','Idly','ఇడ్లీ',40,'4 pieces','tiffin',true,0,4.6,1,'m','idly'),
    row('gheeidly','Ghee karam idly','నెయ్యి కారం ఇడ్లీ',60,'4 pieces','tiffin',true,2,4.8,1,'m','karam',2),
    row('vada','Vada','వడ',35,'2 pieces','tiffin',true,1,4.4,1,'m','vada'),
    row('masaladosa','Masala dosa','మసాలా దోశ',70,'1 dosa','tiffin',true,1,4.5,1,'m','dosa'),
    row('gutti','Gutti vankaya','గుత్తి వంకాయ',70,'250 ml','curry',true,2,4.8,2,'ld','brinjal'),
    row('pappu','Tomato pappu','టమాటా పప్పు',45,'250 ml','dal',true,1,4.6,2,'ld','dal'),
    row('bendi','Bendakaya fry','బెండకాయ వేపుడు',60,'200 g','curry',true,1,4.3,2,'l','okra',2),
    row('aloo','Aloo kurma','ఆలూ కుర్మా',55,'250 ml','curry',true,1,4.2,2,'ld','potato'),
    row('paneer','Paneer butter masala','పనీర్ బటర్ మసాలా',110,'250 ml','curry',true,1,4.5,2,'d','paneer'),
    row('sambar','Sambar','సాంబార్',40,'300 ml','dal',true,1,4.5,2,'mld','sambar'),
    row('rasam','Miriyala rasam','మిరియాల రసం',30,'300 ml','dal',true,3,4.4,2,'ld','rasam'),
    row('kodi','Kodi kura','కోడి కూర',130,'250 ml','curry',false,3,4.7,2,'ld','chicken',2),
    row('gongura','Gongura mutton','గోంగూర మటన్',190,'250 ml','curry',false,2,4.9,2,'d','gongura',1),
    row('egg','Kodi guddu pulusu','కోడిగుడ్డు పులుసు',70,'2 eggs','curry',false,2,4.3,1,'ld','egg'),
    row('chepala','Chepala pulusu','చేపల పులుసు',150,'2 pieces','curry',false,3,4.6,1,'l','fish',0),
    row('rice','Steamed rice','అన్నం',30,'400 g','rice',true,0,4.2,1,'ld','rice'),
    row('pulihora','Pulihora','పులిహోర',50,'350 g','rice',true,1,4.6,1,'l','pulihora'),
    row('chickenbiryani','Chicken dum biryani','చికెన్ దమ్ బిర్యానీ',180,'1 plate','rice',false,2,4.8,1,'ld','biryani'),
    row('paneerbiryani','Paneer biryani','పనీర్ బిర్యానీ',140,'1 plate','rice',true,1,4.3,1,'ld','vegbiryani'),
    row('payasam','Semiya payasam','సేమియా పాయసం',45,'200 ml','sweet',true,0,4.7,1,'ld','payasam')
  ]};
