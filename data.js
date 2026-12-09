"use strict";
/* Новая часть базы. data-base.js даёт window.BASE, здесь всё объединяется в window.DB. */
(() => {
const rows = s => s.trim().split("\n").map(l => l.split("|").map(x => x.trim()));

// ---------- слова по темам: english=перевод ----------
const WORDS = {
"Путешествия":"luggage=багаж;boarding pass=посадочный талон;departure=отправление;arrival=прибытие;delay=задержка;destination=пункт назначения;accommodation=жильё;currency=валюта;customs=таможня;abroad=за границей;sightseeing=осмотр достопримечательностей;guidebook=путеводитель;journey=поездка;voyage=морское путешествие;fare=плата за проезд;resort=курорт;itinerary=маршрут;hitchhike=ехать автостопом;check in=регистрироваться;souvenir=сувенир",
"Еда":"recipe=рецепт;ingredient=ингредиент;flour=мука;garlic=чеснок;cucumber=огурец;cabbage=капуста;beetroot=свёкла;plum=слива;seafood=морепродукты;starter=закуска;main course=основное блюдо;bill=счёт;tip=чаевые;stale=чёрствый;ripe=спелый;raw=сырой;bitter=горький;sour=кислый;boil=варить;fry=жарить",
"Дом":"ceiling=потолок;floor=пол;stairs=лестница;attic=чердак;basement=подвал;kettle=чайник;fridge=холодильник;sink=раковина;tap=кран;pillow=подушка;blanket=одеяло;curtain=занавеска;shelf=полка;drawer=выдвижной ящик;carpet=ковёр;mirror=зеркало;wardrobe=шкаф для одежды;landlord=арендодатель;rent=арендная плата;neighbour=сосед",
"Характер":"generous=щедрый;stubborn=упрямый;reliable=надёжный;selfish=эгоистичный;shy=застенчивый;outgoing=общительный;ambitious=честолюбивый;lazy=ленивый;curious=любознательный;patient=терпеливый;moody=капризный;sensible=благоразумный;sensitive=чувствительный;arrogant=высокомерный;modest=скромный;honest=честный;brave=смелый;polite=вежливый;rude=грубый;cheerful=жизнерадостный",
"Чувства":"annoyed=раздражённый;ashamed=пристыженный;embarrassed=смущённый;delighted=в восторге;disappointed=разочарованный;relieved=испытывающий облегчение;anxious=встревоженный;jealous=ревнивый;proud=гордый;confused=растерянный;exhausted=измотанный;frightened=напуганный;lonely=одинокий;grateful=благодарный;furious=в ярости;astonished=поражённый;bored=скучающий;excited=взволнованный;upset=расстроенный;hopeful=полный надежды",
"Город":"pavement=тротуар;crossroads=перекрёсток;roundabout=круговое движение;traffic jam=пробка;suburb=пригород;outskirts=окраина;pedestrian=пешеход;landmark=достопримечательность;town hall=ратуша;library=библиотека;pharmacy=аптека;bakery=пекарня;car park=парковка;underground=метро;bridge=мост;square=площадь;fountain=фонтан;skyscraper=небоскрёб;crowd=толпа;queue=очередь",
"Природа":"waterfall=водопад;valley=долина;cliff=утёс;shore=берег;island=остров;desert=пустыня;glacier=ледник;meadow=луг;pond=пруд;stream=ручей;thunder=гром;lightning=молния;breeze=лёгкий ветерок;fog=туман;hail=град;squirrel=белка;hedgehog=ёж;owl=сова;whale=кит;dragonfly=стрекоза",
"Деньги":"loan=кредит;debt=долг;savings=сбережения;income=доход;expense=расход;budget=бюджет;discount=скидка;receipt=чек;refund=возврат денег;interest rate=процентная ставка;mortgage=ипотека;tax=налог;wage=заработная плата;bargain=выгодная покупка;borrow=брать взаймы;lend=давать взаймы;owe=быть должным;invest=вкладывать;spend=тратить;earn=зарабатывать",
"Спорт":"referee=судья;opponent=соперник;draw=ничья;score=счёт в игре;pitch=футбольное поле;court=корт;spectator=зритель;coach=тренер;injury=травма;tournament=турнир;defeat=поражение;victory=победа;rowing=гребля;fencing=фехтование;swimming=плавание;cycling=велоспорт;racket=ракетка;helmet=шлем;warm up=разминаться;beat=побеждать соперника",
"Тело":"elbow=локоть;wrist=запястье;ankle=лодыжка;knee=колено;shoulder=плечо;chest=грудная клетка;forehead=лоб;chin=подбородок;cheek=щека;eyebrow=бровь;eyelash=ресница;thumb=большой палец руки;toe=палец ноги;heel=пятка;lung=лёгкое;kidney=почка;liver=печень;spine=позвоночник;skull=череп;rib=ребро"
};

// ---------- phrasal verbs: глагол|перевод|пример|пропущенное ----------
const PHR = rows(`
give up|бросить, сдаться|He decided to ___ smoking.
look after|присматривать|Who will ___ your cat while you're away?
look for|искать|I'm going to ___ a new flat.
look forward to|ждать с нетерпением|I ___ seeing you soon.
look up|найти в справочнике|___ the word in a dictionary.
find out|выяснить|I need to ___ what time the shop closes.
turn on|включить|Could you ___ the heating? It's freezing.
turn off|выключить|Don't forget to ___ the oven.
turn up|появиться неожиданно|He might ___ at the party later.
take off|взлететь|The plane will ___ in ten minutes.
take up|заняться хобби|I want to ___ painting this year.
take after|быть похожим на родственника|You really ___ your mother.
get on with|ладить|I don't ___ my new boss.
get over|оправиться|It took her months to ___ the break-up.
get away with|избежать наказания|You can't ___ cheating forever.
get by|сводить концы с концами|It's hard to ___ on such a small salary.
break down|сломаться|Old cars often ___ in winter.
break up|расстаться|They decided to ___ after five years.
break into|вломиться|Someone tried to ___ our house.
bring up|растить детей|It isn't easy to ___ three children alone.
call off|отменить|They had to ___ the match because of snow.
carry on|продолжать|Please ___ with your work.
carry out|проводить, выполнять|Scientists ___ experiments every day.
come across|случайно найти|I often ___ old photos in the attic.
cut down on|сокращать потребление|You should ___ sugar.
deal with|разбираться с проблемой|I'll ___ the complaints tomorrow.
fall out|поссориться|Close friends sometimes ___ over money.
fill in|заполнить форму|Please ___ this form.
give away|отдать бесплатно|I'm going to ___ my old books.
go on|происходить, продолжаться|What did you see ___ over there?
grow up|вырасти|What do you want to be when you ___?
hang up|повесить трубку|Don't ___! I haven't finished.
hold on|подождать|___ a minute, please.
keep up with|не отставать|She walks so fast that I can't ___ her.
let down|подвести|I promise I won't ___ you.
make up|выдумать|Children often ___ stories.
pick up|забрать, подобрать|Can you ___ me from the station?
point out|указать на факт|I'd like to ___ a mistake in the report.
put away|убрать на место|___ your toys, please.
run into|случайно встретить|I sometimes ___ my old teacher in town.
set off|отправиться в путь|We should ___ early to avoid traffic.
set up|основать|They want to ___ their own company.
show off|хвастаться|He likes to ___ his new car.
sort out|уладить|We need to ___ this problem today.
stand for|обозначать (аббревиатуру)|What does "UN" ___?
try on|примерить|Can I ___ these jeans?
wear out|износить|Children ___ their shoes very quickly.
work out|вычислить, разобраться|I can't ___ the answer.
`);

// ---------- идиомы: выражение|значение|пример ----------
const IDIOMS = rows(`
a piece of cake|очень легко|The exam was a piece of cake.
under the weather|нездоровится|I'm a bit under the weather.
break the ice|разрядить обстановку|A game helped to break the ice.
once in a blue moon|очень редко|We eat out once in a blue moon.
spill the beans|проболтаться|Don't spill the beans about the present.
cost an arm and a leg|стоить очень дорого|The car cost an arm and a leg.
hit the books|засесть за учёбу|I must hit the books tonight.
hit the sack|лечь спать|I'm exhausted, I'll hit the sack.
bite the bullet|стиснуть зубы и сделать|I bit the bullet and went to the dentist.
beat around the bush|ходить вокруг да около|Stop beating around the bush.
let the cat out of the bag|выдать секрет|He let the cat out of the bag.
pull someone's leg|разыгрывать|Relax, I'm only pulling your leg.
on cloud nine|на седьмом небе|She was on cloud nine after the news.
feel blue|грустить|He's been feeling blue lately.
see eye to eye|сходиться во мнениях|We don't see eye to eye on this.
call it a day|закончить на сегодня|Let's call it a day.
in hot water|в беде, с неприятностями|He's in hot water with his boss.
the last straw|последняя капля|His rude reply was the last straw.
miss the boat|упустить шанс|Apply now or you'll miss the boat.
sit on the fence|не принимать ничью сторону|You can't sit on the fence forever.
burn the midnight oil|работать допоздна|Students burn the midnight oil before exams.
get cold feet|струсить в последний момент|He got cold feet before the wedding.
keep an eye on|присматривать|Keep an eye on my bag.
make ends meet|сводить концы с концами|They struggle to make ends meet.
a blessing in disguise|нет худа без добра|Losing that job was a blessing in disguise.
add fuel to the fire|подливать масла в огонь|Shouting will only add fuel to the fire.
cut corners|халтурить, экономить на качестве|Builders shouldn't cut corners.
go the extra mile|сделать больше требуемого|Our teacher always goes the extra mile.
hit the nail on the head|попасть в точку|You've hit the nail on the head.
learn by heart|выучить наизусть|We had to learn the poem by heart.
out of the blue|неожиданно|She called me out of the blue.
rain cats and dogs|лить как из ведра|It's raining cats and dogs.
speak of the devil|лёгок на помине|Speak of the devil, here's Tom!
take it easy|не напрягаться|Take it easy this weekend.
the ball is in your court|теперь твой ход|I've made an offer; the ball is in your court.
through thick and thin|в горе и в радости|They stayed friends through thick and thin.
up in the air|ещё не решено|Our holiday plans are still up in the air.
wrap your head around|осмыслить|I can't wrap my head around this rule.
break a leg|ни пуха ни пера|You're on stage next. Break a leg!
couch potato|лежебока у телевизора|Don't be a couch potato, go outside.
`);

// ---------- неправильные глаголы: V1 V2 V3 перевод ----------
const IRR = rows(`
be|was/were|been|быть
beat|beat|beaten|бить
become|became|become|становиться
begin|began|begun|начинать
bend|bent|bent|гнуть
bite|bit|bitten|кусать
blow|blew|blown|дуть
break|broke|broken|ломать
bring|brought|brought|приносить
build|built|built|строить
buy|bought|bought|покупать
catch|caught|caught|ловить
choose|chose|chosen|выбирать
come|came|come|приходить
cost|cost|cost|стоить
cut|cut|cut|резать
do|did|done|делать
draw|drew|drawn|рисовать
drink|drank|drunk|пить
drive|drove|driven|водить
eat|ate|eaten|есть
fall|fell|fallen|падать
feed|fed|fed|кормить
feel|felt|felt|чувствовать
fight|fought|fought|драться
find|found|found|находить
fly|flew|flown|летать
forget|forgot|forgotten|забывать
forgive|forgave|forgiven|прощать
freeze|froze|frozen|замерзать
get|got|got|получать
give|gave|given|давать
go|went|gone|идти
grow|grew|grown|расти
hang|hung|hung|вешать
have|had|had|иметь
hear|heard|heard|слышать
hide|hid|hidden|прятать
hit|hit|hit|ударять
hold|held|held|держать
hurt|hurt|hurt|причинять боль
keep|kept|kept|хранить
know|knew|known|знать
lay|laid|laid|класть
lead|led|led|вести
leave|left|left|уходить
lend|lent|lent|давать взаймы
let|let|let|позволять
lie|lay|lain|лежать
lose|lost|lost|терять
make|made|made|создавать
mean|meant|meant|означать
meet|met|met|встречать
pay|paid|paid|платить
put|put|put|ставить
read|read|read|читать
ride|rode|ridden|ездить верхом
ring|rang|rung|звонить
rise|rose|risen|подниматься
run|ran|run|бежать
say|said|said|сказать
see|saw|seen|видеть
seek|sought|sought|искать, стремиться
sell|sold|sold|продавать
send|sent|sent|отправлять
shake|shook|shaken|трясти
shine|shone|shone|сиять
shoot|shot|shot|стрелять
show|showed|shown|показывать
shut|shut|shut|закрывать
sing|sang|sung|петь
sink|sank|sunk|тонуть
sit|sat|sat|сидеть
sleep|slept|slept|спать
speak|spoke|spoken|говорить
spend|spent|spent|тратить
stand|stood|stood|стоять
steal|stole|stolen|красть
stick|stuck|stuck|клеить
swear|swore|sworn|клясться
sweep|swept|swept|подметать
swim|swam|swum|плавать
swing|swung|swung|качать
take|took|taken|брать
teach|taught|taught|учить
tear|tore|torn|рвать
tell|told|told|рассказывать
think|thought|thought|думать
throw|threw|thrown|бросать
understand|understood|understood|понимать
wake|woke|woken|будить
wear|wore|worn|носить
win|won|won|выигрывать
write|wrote|written|писать
`);

// ---------- вопросы: тема|вопрос|верный|неверный|неверный|неверный|разбор ----------
const MC = rows(`
cond|If you heat water to 100°C, it ___.|boils|will have boiled|would boil|boiled|Zero conditional для законов природы: обе части в Present Simple.
cond|If she studies, she ___ the test.|will pass|passes will|would have passed|passed|First conditional: if + Present, will + V.
cond|I'll call you as soon as I ___ home.|get|will get|would get|got|После as soon as о будущем ставится Present.
cond|If I ___ a million dollars, I would buy an island.|had|have|will have|would have|Second conditional: if + Past Simple.
cond|If he were taller, he ___ basketball.|would play|will play|played|had played|Second conditional: would + V в главной части.
cond|If we had booked earlier, we ___ a better room.|would have got|will get|would get|had got|Third conditional: would have + V3.
cond|I wouldn't have been late if the bus ___ on time.|had come|came|would come|has come|Third conditional: if + Past Perfect.
cond|You won't improve ___ you practise.|unless|if|when|in case|Unless = if not.
cond|Take an umbrella ___ it rains.|in case|unless|provided|even|In case — «на случай если».
cond|You can borrow my car ___ you drive carefully.|as long as|unless|in case|even though|As long as — «при условии что».
cond|___ I known about the problem, I would have helped.|Had|If|Should|Were|Инверсия: Had I known = If I had known.
cond|___ I to lose my job, I would move abroad.|Were|Had|Should|If|Were I to… — формальный second conditional.
cond|If it ___ for your help, I would have failed.|hadn't been|wasn't been|weren't|wouldn't be|If it hadn't been for — «если бы не».
cond|She would be a doctor now if she ___ medicine.|had studied|studies|would study|has studied|Mixed: причина в прошлом, результат сейчас.
cond|If I weren't so busy, I ___ you yesterday.|would have helped|will help|help|had helped|Mixed: постоянное свойство сейчас, результат в прошлом.
gram|I've known her ___ we were children.|since|for|from|during|Since + момент начала.
gram|He has been waiting ___ two hours.|for|since|during|from|For + продолжительность.
gram|Look at those clouds! It ___ rain.|is going to|will to|is about|shall to|Be going to — прогноз по явным признакам.
gram|This time tomorrow I ___ on the beach.|will be lying|will lie|lie|am lain|Future Continuous: действие в процессе.
gram|When I was a child, I ___ play outside all day.|would|was used to|am used to|use to|Would для повторяющихся действий в прошлом.
gram|The windows ___ every week.|are cleaned|clean|are cleaning|have cleaning|Present Simple Passive: are + V3.
gram|My bike ___ last night.|was stolen|stole|has stolen|was stealing|Past Simple Passive.
gram|She asked me if I ___ her the day before.|had seen|have seen|saw to|see|Косвенная речь: Past → Past Perfect.
gram|You ___ pay; it's free.|don't have to|mustn't|can't|shouldn't to|Don't have to — нет необходимости.
gram|You ___ be hungry; you've just eaten!|can't|mustn't|needn't to|don't|Can't — уверенность, что это не так.
gram|I enjoy ___ in the morning.|running|to run|run|ran|После enjoy идёт -ing.
gram|We decided ___ the offer.|to accept|accepting|accept|accepted|После decide идёт to + V.
gram|I remember ___ the door, so it must be locked.|locking|to lock|lock|to have lock|Remember doing — помнить, что уже сделал.
gram|Please remember ___ the door when you leave.|to lock|locking|lock|locked|Remember to do — не забыть сделать.
gram|The man ___ car was stolen called the police.|whose|who|which|that|Whose — «чей».
gram|This is the town ___ I was born.|where|which|who|what|Where — о месте.
gram|There are ___ apples in the basket.|a few|a little|much|any of|A few с исчисляемыми.
gram|We have ___ time left, so hurry up.|little|few|many|a few|Little — «почти нет» с неисчисляемыми.
gram|She is ___ student in the class.|the most hard-working|most hard-working than|more hard-working|the more hard-working|Превосходная степень с the most.
gram|The test wasn't ___ difficult as I expected.|as|so much than|more|such|Not as … as — «не такой … как».
gram|It was ___ a good film that I saw it twice.|such|so|very|too|Such a + прилагательное + существительное.
prep|She is afraid ___ spiders.|of|from|at|with|Be afraid of.
prep|I'm interested ___ history.|in|on|at|for|Be interested in.
prep|He is good ___ solving problems.|at|in|on|with|Be good at.
prep|It depends ___ the weather.|on|of|from|at|Depend on.
prep|We arrived ___ London at noon.|in|to|at the|on|Arrive in + город или страна.
prep|We arrived ___ the airport late.|at|to|in to|on|Arrive at + здание или место.
prep|The meeting is ___ Monday.|on|in|at|by|On с днями недели.
prep|I was born ___ July.|in|on|at|by|In с месяцами.
prep|The shop closes ___ midnight.|at|on|in|to|At с точным временем.
prep|You must finish ___ Friday at the latest.|by|until|since|during|By — не позже срока.
prep|I'll wait here ___ you come back.|until|by|during|to|Until — до момента, действие длится.
prep|She apologised ___ the mistake.|for|of|about of|on|Apologise for.
prep|He insisted ___ paying the bill.|on|in|at|for|Insist on.
prep|This song reminds me ___ my school days.|of|about to|on|from|Remind somebody of.
prep|Are you married ___ a doctor?|to|with|on|for|Be married to.
prep|I congratulated him ___ passing the exam.|on|with|for with|about|Congratulate on.
prep|She is responsible ___ the whole project.|for|of|on|at|Be responsible for.
prep|He's been accused ___ theft.|of|for|in|with|Accuse of.
prep|We're proud ___ our daughter.|of|for|with|by|Be proud of.
prep|I'm tired ___ waiting.|of|from|with of|at|Be tired of — надоело.
coll|Can I ___ a photo of you?|take|make|do|get|Take a photo.
coll|Try not to ___ any noise.|make|do|take|give|Make noise.
coll|I need to ___ some exercise.|do|make|give|take up with|Do exercise.
coll|Let's ___ a break.|take|do|make|give|Take a break.
coll|She ___ a great effort to learn Japanese.|made|did|took|gave to|Make an effort.
coll|He ___ me a lie.|told|said|spoke|made|Tell a lie.
coll|Please don't ___ my time.|waste|lose|spend out|miss|Waste time.
coll|He ___ the exam with flying colours.|passed|succeeded|won|made|Pass an exam.
coll|The film ___ a deep impression on me.|made|did|took|put up|Make an impression.
coll|We ___ a good time at the party.|had|made|did|took|Have a good time.
coll|I'd like ___ coffee, please.|strong|powerful|hard|heavy|Strong coffee.
coll|There's ___ traffic this morning.|heavy|strong|big|hard|Heavy traffic.
coll|She speaks ___ English.|fluent|fluid|flowing|running|Fluent English.
coll|He is a ___ smoker.|heavy|strong|big deal|hard|Heavy smoker.
coll|The hotel is ___ booked for August.|fully|totally of|deeply|highly|Fully booked.
form|The ___ of the town is about 50,000. (POPULATE)|population|populating|popularity|populous|Populate → population.
form|Thank you for your ___. (KIND)|kindness|kindly|unkind|kinder|Kind → kindness.
form|It's ___ to park here. (POSSIBLE)|impossible|unpossible|possibly|possibility|Перед p приставка im-.
form|The museum is ___ worth visiting. (DEFINITE)|definitely|definite|definition|define|Нужно наречие: definitely.
form|He is a talented ___. (MUSIC)|musician|musical|musicist|musically|Профессия: musician.
form|The ___ of the Eiffel Tower is about 300 metres. (HIGH)|height|highness|highly|heighten|High → height.
form|We were amazed by the ___ of the river. (WIDE)|width|wideness of|widely|widen|Wide → width.
form|Exercise will ___ your muscles. (STRONG)|strengthen|strength|strongly|stronger|Нужен глагол: strengthen.
form|She has a very ___ job. (STRESS)|stressful|stressed|stressless of|stressing out|Stressful — вызывающий стресс.
form|He answered all the questions ___. (CORRECT)|correctly|correct|correction|incorrectness|Наречие описывает, как ответил.
`);

// неверные варианты для старых заданий на словообразование (по правильному ответу)
const FORMFIX = {
commitment:"committing|committedly|commit",communication:"communicative|communicating|communicate",reliable:"reliant on|relying|reliability",efficiently:"efficient|efficiency|inefficient",unemployed:"unemployment|employer|employing",satisfied:"satisfying|satisfaction|satisfactory",
pollution:"pollutant|polluting|polluted",renewable:"renewal|renewing|renew",harmful:"harmless|harmed|harmfully",destruction:"destructive|destroying|destroyer",endangered:"dangerous|danger|dangerously",illegal:"unlegal|legally|legality",
useful:"useless|usage|usefully",addictive:"addicted|addiction|addictively",invention:"inventor|inventive|inventing",automatically:"automatic|automation|automate",security:"secure|securely|secureness",unaffordable:"affording|unafforded|affordably",
healthy:"health|healthily|healthful of",fitness:"fitting|fitter|fitment",recovery:"recovering|recovered|recover",anxious:"anxiety|anxiously|anxiousness",preventable:"prevention|preventing|preventive of",exhausted:"exhausting|exhaustion|exhaustive",
important:"importance|importantly|unimportantly",inaccurate:"unaccurate|accuracy|accurately",honesty:"honestly|honest|dishonest",suspicious:"suspect|suspicion|suspected",unreliable:"reliant|reliability|rely",inequality:"equally|unequal|equalness",
scholarship:"scholar|schooling|scholarly",contribution:"contributor|contributing|contribute",discovery:"discoverer|discovering|discover",curious:"curiosity|curiously|curiousness",surprisingly:"surprising|surprised|surprise",disqualified:"unqualify|qualification|qualifying"
};

// ---------- предложения для сборки ----------
const SENT = rows(`
Мне нравится читать перед сном.|I enjoy reading before going to bed
Ты когда-нибудь был в Лондоне?|Have you ever been to London
Если будет солнечно, мы пойдём на пляж.|If it is sunny we will go to the beach
Она работает здесь с прошлого года.|She has worked here since last year
Я не мог перестать смеяться.|I could not stop laughing
Он спросил, где я живу.|He asked me where I lived
Этот фильм стоит посмотреть.|This film is worth watching
Мы так устали, что сразу легли спать.|We were so tired that we went to bed at once
Чем раньше мы выйдем, тем лучше.|The earlier we leave the better
Мне бы хотелось уметь играть на пианино.|I wish I could play the piano
Не забудь выключить свет.|Do not forget to turn off the light
Она слишком молода, чтобы водить машину.|She is too young to drive a car
Пока я готовил, зазвонил телефон.|While I was cooking the phone rang
Нас попросили подождать снаружи.|We were asked to wait outside
Я бы предпочёл остаться дома.|I would rather stay at home
`);

// ---------- объединение ----------
const B = window.BASE;
const words = B.words.slice();
for (const [topic, s] of Object.entries(WORDS))
  for (const pair of s.split(";")){ const [en, ru] = pair.split("="); words.push([en, ru, topic]); }

for (const q of B.mc) if (q.t === "form" && FORMFIX[q.o[0]]) q.o = [q.o[0], ...FORMFIX[q.o[0]].split("|")];
const mc = B.mc.concat(MC.map(r => ({t:r[0], q:r[1], o:r.slice(2,6), e:r[6]})));

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.random()*(i+1)|0; [a[i],a[j]] = [a[j],a[i]]; } return a; };
const others = (list, right, n=3) => shuffle([...new Set(list.filter(x => x !== right))]).slice(0, n);

// вопросы, которые строятся из словарей (разные неверные варианты при каждой загрузке)
const phrRu = PHR.map(p => p[1]), idRu = IDIOMS.map(p => p[1]), idEn = IDIOMS.map(p => p[0]);
for (const [v, ru, ex] of PHR)
  mc.push({t:"phr", q:`What does “${v}” mean?`, o:[ru, ...others(phrRu, ru)], e:`${v} — ${ru}. ${ex.replace("___", v)}`});
for (const [id, ru, ex] of IDIOMS){
  mc.push({t:"idiom", q:`“${ex}” What does “${id}” mean?`, o:[ru, ...others(idRu, ru)], e:`${id} — ${ru}.`});
  mc.push({t:"idiom", q:`Which idiom means «${ru}»?`, o:[id, ...others(idEn, id)], e:`${id} — ${ru}. ${ex}`});
}
for (const [v1, v2, v3, ru] of IRR){
  const reg = /e$/.test(v1) ? v1 + "d" : v1 + "ed";
  const make = (form, name) => {
    const wrong = [...new Set([reg, v2, v3, v1, v1 + "en", v1 + "t"])].filter(x => x !== form && x !== "shined" && !(form.includes("/") && form.split("/").includes(x)));
    mc.push({t:"irr", q:`${name} of “${v1}” (${ru}) is…`, o:[form, ...wrong.slice(0,3)], e:`${v1} — ${v2} — ${v3}.`});
  };
  make(v2, "Past Simple"); make(v3, "Past Participle (V3)");
}
const wordRu = words.map(w => w[1]), wordEn = words.map(w => w[0]);
const seenWord = new Set();
const uniqueWords = words.filter(w => !seenWord.has(w[0]) && seenWord.add(w[0]));
for (const [en, ru] of uniqueWords){
  mc.push({t:"vocab", q:`What does “${en}” mean?`, o:[ru, ...others(wordRu, ru)], e:`${en} — ${ru}.`});
  mc.push({t:"vocab", q:`How do you say «${ru}» in English?`, o:[en, ...others(wordEn, en)], e:`${en} — ${ru}.`});
}

window.DB = {
  topics:{gram:"Grammar", cond:"Conditionals", phr:"Phrasal verbs", idiom:"Idioms", form:"Word formation", coll:"Collocations", prep:"Prepositions", irr:"Irregular verbs", vocab:"Vocabulary"},
  mc, words:uniqueWords, sent:B.sent.concat(SENT), err:B.err, read:B.read, lessons:B.lessons, phr:PHR, idioms:IDIOMS, irr:IRR
};
})();
