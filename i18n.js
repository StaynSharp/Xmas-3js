// Wire data, signatures and the author's note stay in their original language.
export const lang = () => typeof location !== 'undefined' && new URL(location.href).searchParams.get('lang') === 'zh' ? 'zh' : 'en';
export function localizedURL(link, language = lang()) {
  const url = new URL(link);
  url.searchParams.set('lang',language);
  return url.href;
}
const words = new Map([
['A little light after the letter','读完信，再送一束光'],['Choose a shape','选个形状'],['Heart','爱心'],['Star','星星'],['Infinity','无限 ∞'],['Initial','名字首字母'],['Christmas tree','圣诞树'],['Snowflake','雪花'],['No surprise','只寄这封信'],
['Short links are encrypted at rest and auto-deleted after 90 days. We never store contacts or emails.','短链接在服务端加密存储并在 90 天后自动删除；本站绝不保存联系人或邮箱。'],
['Could not prepare this card. Try again.','贺卡还没准备好，请再试一次。'],
['Show distance from this city on the card','在贺卡上显示两座城市的距离'],
['CHRISTMAS POST','圣诞邮局'],['Someone remembered you.','有人惦记着你。'],['SCAN TO SEND','扫码寄信'],
['Santa flew {km} km','圣诞老人飞了 {km} 公里'],
['Choose a city from the list to see its arrival.','选一座城市，先看看雪橇到站时的风景。'],
['Preparing the skyline…','正在铺开雪夜的城景……'],['Try again','重试'],['Continue to gift','去拆礼物'],
['This card could not be found.','没有找到这张贺卡。'],['Check the full link, including the part after #.','请确认贺卡链接完整，包含 # 后面的内容。'],
['This greeting is unavailable. Please try again.','暂时无法打开贺卡，请重试。'],['Opening your card…','正在打开贺卡……'],
['We couldn’t load this skyline.','这座城的雪夜暂时没能加载。'],['Winter impression','冬夜印象'],['Christmas in Lapland','拉普兰的圣诞节'],
['Short links are busy. Try again later or use a full link.','短链接服务繁忙，请稍后重试或使用完整链接。'],
['This full link contains the message. Share it privately.','完整链接包含祝福正文，请私下分享。'],
['Christmas, Delivered','圣诞来信'],['CHRISTMAS, DELIVERED','圣诞来信'],['One more stop','圣诞来信'],
['A CHRISTMAS DELIVERY','圣诞专递'],['Send a little Christmas','送一份圣诞心意'],
['Someone on your mind this Christmas?','这个圣诞，你想起了谁？'],['Write your card','写张圣诞卡'],
['This greeting link couldn’t be opened.','无法打开这封贺卡，请检查链接是否完整。'],
['Play music','播放音乐'],['Tap for sound','开启声音'],['Mute sound','静音'],['‹ Back','‹ 返回'],
['By the fire','壁炉旁'],['Skip opening','直接进屋'],['Put a log on the fire','添一块木柴'],['Firewood','木柴'],
['Pick up the card','拿起贺卡'],['Put the card down','放下贺卡'],['Dear…','亲爱的……'],['To','收件人'],
['Your friend’s name','你想寄给谁？'],['Your message','你的祝福'],['I’m thinking of you this Christmas…','这个圣诞，我想起了你……'],
['Sign the tag','亲笔签名'],['· optional','· 选填'],['Optional signature drawing area','签名区，可留空'],
['Clear drawing','清除签名'],['Choose the flight cities','这份心意寄往哪里？'],['From','从哪里寄出'],["Santa's Lapland",'圣诞老人的拉普兰'],
['Suggest my city','查找我所在的城市'],['Use Lapland','从拉普兰出发'],['To city','寄到哪里'],['Search or enter a city','搜索或输入城市'],
['Choose a matching city to map the flight. A custom city name can also appear on the parcel.','从列表中选择城市即可规划航线。自填的城市名也能写在包裹上。'],
['City search data by','城市数据来源'],['Wrap the card','把贺卡交给圣诞老人'],['Looking for your approximate city…','正在查找你所在的城市……'],
['Check this suggestion before you send.','请确认推荐的城市是否正确。'],['Your city entry was kept.','已保留你输入的城市。'],
['City suggestion is unavailable. Enter your city or use Lapland.','未能定位，请输入城市或选择拉普兰。'],
['Enter a name.','请填写名字。'],['Write a message.','写几句祝福吧。'],
['CHRISTMAS DELIVERY','圣诞专递'],['Wrapped with love','贺卡装好了'],['Anyone with this link can open the greeting.','把链接发给你惦记的人。拿到链接的人都能拆开贺卡。'],
['Share greeting','分享贺卡'],['Copy link for WeChat','复制链接发给微信好友'],['Share a public postcard','分享雪夜明信片'],['Copy link','复制链接'],['Preview greeting','预览贺卡'],['Edit','修改'],
['Your greeting link','贺卡链接'],['Greeting link','贺卡链接'],['Preparing your short link…','正在生成短链接……'],['Your link is ready.','链接已生成。'],
['Retry short link','重试短链接'],['Use full link','使用完整链接'],['Couldn’t save your greeting. Try again or use a longer link.','未能保存贺卡，请重试或使用完整链接。'],
['Link copied.','链接已复制。'],['Link copied — paste it in a WeChat chat to send.','链接已复制，回到微信聊天框粘贴发送即可。'],['Select and copy this link.','请选中并复制链接。'],['This card needs a short link. Please retry.','这张贺卡需要短链接，请重试。'],
['Your full link is ready.','完整链接已生成。'],['Public postcard saved. The card and signature stay on your greeting link.','明信片已保存。祝福和签名只在贺卡链接中可见。'],
['The postcard is unavailable on this device.','此设备暂时无法生成明信片。'],['A Christmas delivery for someone you miss','圣诞节，给惦记的人送一份心意'],
['Unwrap the gift','拆开礼物'],['Merry Christmas','圣诞快乐'],['Hand-drawn signature','亲笔签名'],['A CHRISTMAS DELIVERY','圣诞专递'],
['Tap the parcel to unwrap your card.','轻触礼物，打开贺卡。'],['Make one for someone','我也想寄一张'],['Replay the flight','再看一遍飞行'],['Watch the flight','看看贺卡怎么飞来的'],
['Back to sharing','返回分享'],['Unwrap','拆开'],['Show mi','换成英里'],['Show km','换成公里'],['traveled','已飞行'],['to destination','还剩'],
['Back to the card','返回贺卡'],['Skip to the gift','直接去拆礼物'],['Skip to arrival','直接看抵达'],['Christmas flight','圣诞航班'],['Skip to gift','直接去拆礼物'],
['Go to sharing','去分享贺卡'],['Map data ©','地图数据 ©'],['OpenStreetMap contributors','OpenStreetMap 贡献者'],['AT THE ROOFTOP','雪橇到站啦'],
['Your card has arrived.','礼物已经到窗前了。'],['Santa has your card.','圣诞老人已经带上你的贺卡。']
]);
const places = new Map();
export function registerLandmark(en,zh){ if(zh) places.set(en,zh); }
function names(en, zh) {
  const translations=zh.split('|');
  en.split('|').forEach((s,i)=>places.set(s,translations[i]));
}
names("Santa's Lapland|Rovaniemi|Finnish Lapland|Pisa|Giza|Agra|Rio de Janeiro|Shanghai|Beijing|Shenzhen|Guangzhou|Hangzhou|Chengdu|Hong Kong|Taipei|Tokyo|Osaka|Seoul|Singapore|Bangkok|Kuala Lumpur|Manila|Jakarta|Delhi|Mumbai|Dubai|London|Manchester|Dublin|Paris|Amsterdam|Berlin|Munich|Zurich|Vienna|Rome|Madrid|Barcelona|Lisbon|Stockholm|Oslo|Copenhagen|Helsinki|New York|Boston|Washington|Chicago|Seattle|San Francisco|Los Angeles|Austin|Miami|Vancouver|Toronto|Montreal|Mexico City|São Paulo|Buenos Aires|Sydney|Melbourne|Auckland|Cape Town|Nairobi",
'圣诞老人的拉普兰|罗瓦涅米|芬兰拉普兰|比萨|吉萨|阿格拉|里约热内卢|上海|北京|深圳|广州|杭州|成都|香港|中国台北|东京|大阪|首尔|新加坡|曼谷|吉隆坡|马尼拉|雅加达|德里|孟买|迪拜|伦敦|曼彻斯特|都柏林|巴黎|阿姆斯特丹|柏林|慕尼黑|苏黎世|维也纳|罗马|马德里|巴塞罗那|里斯本|斯德哥尔摩|奥斯陆|哥本哈根|赫尔辛基|纽约|波士顿|华盛顿|芝加哥|西雅图|旧金山|洛杉矶|奥斯汀|迈阿密|温哥华|多伦多|蒙特利尔|墨西哥城|圣保罗|布宜诺斯艾利斯|悉尼|墨尔本|奥克兰|开普敦|内罗毕');
names('Italy|Egypt|India|Brazil|China|Taiwan|Japan|South Korea|Thailand|Malaysia|Philippines|Indonesia|UAE|UK|Ireland|France|Netherlands|Germany|Switzerland|Austria|Spain|Portugal|Sweden|Norway|Denmark|Finland|USA|DC|Canada|Mexico|Argentina|Australia|New Zealand|South Africa|Kenya|United States|United Kingdom|United Arab Emirates|Guangdong|Zhejiang|Sichuan|England|California',
'意大利|埃及|印度|巴西|中国|中国台湾|日本|韩国|泰国|马来西亚|菲律宾|印度尼西亚|阿联酋|英国|爱尔兰|法国|荷兰|德国|瑞士|奥地利|西班牙|葡萄牙|瑞典|挪威|丹麦|芬兰|美国|哥伦比亚特区|加拿大|墨西哥|阿根廷|澳大利亚|新西兰|南非|肯尼亚|美国|英国|阿联酋|广东|浙江|四川|英格兰|加利福尼亚');
names('Leaning Tower of Pisa|Giza pyramids|Taj Mahal|Christ the Redeemer|Petronas Twin Towers|Bank of China Tower|Oriental Pearl Tower|Canton Tower|Empire State Building|Elizabeth Tower|Taipei 101|Tokyo Tower|N Seoul Tower|Marina Bay Sands|Temple of Heaven|Osaka Castle|Burj Khalifa|Wat Arun|Eiffel Tower|Brandenburg Gate|Colosseum|Sagrada Família|Canal houses|St. Stephen’s Cathedral|Sydney Opera House|Golden Gate Bridge|Space Needle|Willis Tower|United States Capitol|Hollywood Sign',
'比萨斜塔|吉萨金字塔|泰姬陵|基督像|双子塔|中银大厦|东方明珠塔|广州塔|帝国大厦|伊丽莎白塔|台北 101|东京塔|南山首尔塔|滨海湾金沙|天坛|大阪城|哈利法塔|郑王庙|埃菲尔铁塔|勃兰登堡门|罗马斗兽场|圣家堂|运河屋舍|圣斯蒂芬大教堂|悉尼歌剧院|金门大桥|太空针塔|威利斯大厦|美国国会大厦|好莱坞标志');
names('Wuhan|Xi’an|Tianjin|Istanbul|Moscow|Brasília|Brasilia|Hubei|Jiangsu|Shaanxi','武汉|西安|天津|伊斯坦布尔|莫斯科|巴西利亚|巴西利亚|湖北|江苏|陕西');
names('Ping An Finance Centre|Tianjin Radio and Television Tower|CN Tower|Yellow Crane Tower|Giant Wild Goose Pagoda|Leifeng Pagoda|Sultanahmet Mosque','平安金融中心|天津广播电视塔|加拿大国家电视塔|黄鹤楼|大雁塔|雷峰塔|蓝色清真寺');
names('Yueyang|Yueyang Tower|Changsha|Hunan|New York City|Brasilia Cathedral|Saint Basil’s Cathedral|The National Monument','岳阳|岳阳楼|长沙|湖南|纽约|巴西利亚大教堂|圣瓦西里大教堂|印度尼西亚国家纪念碑');
names('Doha|Abu Dhabi|George Town|Penang|Phuket|Brisbane|Christchurch|Venice|Florence|Milan|Brussels|Budapest|Reykjavik|Reykjavík|Geneva|Edinburgh|Honolulu|Las Vegas|Zürich|Montréal|Kyoto|Macau|Athens|Prague|Chongqing|Harbin|Nanjing|Suzhou|Xiamen|Hyderabad|Kolkata|Jaipur|Cairo|Alexandria|Ho Chi Minh City|Hanoi|Busan|Saint Petersburg|Lima|Santiago|Riyadh|Casablanca','多哈|阿布扎比|乔治市|槟城|普吉|布里斯班|克赖斯特彻奇|威尼斯|佛罗伦萨|米兰|布鲁塞尔|布达佩斯|雷克雅未克|雷克雅未克|日内瓦|爱丁堡|檀香山|拉斯维加斯|苏黎世|蒙特利尔|京都|澳门|雅典|布拉格|重庆|哈尔滨|南京|苏州|厦门|海得拉巴|加尔各答|斋浦尔|开罗|亚历山大|胡志明市|河内|釜山|圣彼得堡|利马|圣地亚哥|利雅得|卡萨布兰卡');
names('Qatar|Belgium|Hungary|Iceland|Greece|Czechia|Türkiye|Vietnam|Russia|Peru|Chile|Saudi Arabia|Morocco','卡塔尔|比利时|匈牙利|冰岛|希腊|捷克|土耳其|越南|俄罗斯|秘鲁|智利|沙特阿拉伯|摩洛哥');
names('Rizal Monument|Museum of Islamic Art|Sheikh Zayed Grand Mosque|Penang Bridge & Komtar|Big Buddha & Old Town|Story Bridge|Cardboard Cathedral|Grossmünster|St. Mark’s Campanile|Florence Cathedral|Duomo di Milano|Atomium|Hungarian Parliament Building|Hallgrímskirkja|Jet d’Eau|Stockholm City Hall|Oslo Opera House|Nyhavn & Round Tower|Helsinki Cathedral|Samuel Beckett Bridge|Beetham Tower|Edinburgh Castle|Canada Place|Olympic Stadium Tower|Zakim Bridge|Freedom Tower|Frost Bank Tower|Obelisco de Buenos Aires|Aloha Tower & Diamond Head|The STRAT Tower','黎刹纪念碑|伊斯兰艺术博物馆|谢赫扎耶德大清真寺|槟威大桥与光大摩天楼|普吉大佛与老街|故事桥|纸板大教堂|苏黎世大教堂|圣马可钟楼|圣母百花大教堂|米兰大教堂|原子球塔|匈牙利国会大厦|哈尔格林姆斯教堂|日内瓦大喷泉|斯德哥尔摩市政厅|奥斯陆歌剧院|新港与圆塔|赫尔辛基大教堂|塞缪尔·贝克特桥|比瑟姆塔|爱丁堡城堡|加拿大广场|蒙特利尔奥林匹克体育场|扎基姆大桥|自由塔|奥斯汀冰霜银行大厦|布宜诺斯艾利斯方尖碑|阿罗哈塔与钻石山|拉斯维加斯云霄塔');
names('Yasaka Pagoda|Macau Tower|Hagia Sophia|Parthenon|Old Town Bridge Tower|Frauenkirche|Belém Tower|Sky Tower|National Monument (Monas)|Wuhouci Temple|Hongya Cave (Hongyadong)|St. Sophia Cathedral|Dr. Sun Yat-sen Mausoleum|Cold Mountain Temple|Nanputuo Temple|Dufu Pavilion|Gateway of India|Red Fort|Charminar|Howrah Bridge|Hawa Mahal|Egyptian Museum|Bibliotheca Alexandrina|Castle of Good Hope|Kenyatta International Convention Centre|Eureka Tower|Independence Palace|Temple of Literature|Gwangan Grand Bridge|Royal Palace of Madrid|Hermitage Museum|Mexico City Metropolitan Cathedral|São Paulo Cathedral|Government Palace, Peru|La Moneda Palace|Kingdom Centre|King Hassan II Mosque','八坂塔|澳门旅游塔|圣索菲亚大教堂|帕特农神庙|老城桥塔|圣母教堂|贝伦塔|天空塔|国家纪念碑|武侯祠|洪崖洞|圣索菲亚教堂|中山陵|寒山寺|南普陀寺|杜甫江阁|印度门|德里红堡|查米纳尔门|豪拉大桥|风之宫|埃及博物馆|亚历山大图书馆|好望堡|肯雅塔国际会议中心|尤里卡大厦|统一宫|河内文庙|广安大桥|马德里王宫|艾尔米塔什博物馆|墨西哥城主教座堂|圣保罗主教座堂|秘鲁政府宫|拉莫内达宫|王国中心|哈桑二世清真寺');
// These names include a region or canonical ID to disambiguate namesakes.
const qualifiedNames = new Map([
  [9181182,'濮阳'],[1798425,'浦阳'],[1179400,'费萨拉巴德'],[1848354,'横滨'],
  [1912214,'南海区'],[2036892,'呼和浩特'],[3117735,'马德里'],[1871859,'平壤'],
  [1259229,'浦那'],[1269515,'斋浦尔'],[2314302,'金沙萨'],[2293538,'阿比让'],[160263,'达累斯萨拉姆'],
  [1886760,'苏州'],[1793743,'宿州'],[1927639,'岳阳'],[1815577,'长沙'],
]);
const cityShards = new Map();
export function cityDisplay(place, language=lang()) {
  if(place?.label==='Rovaniemi, Finnish Lapland') return language==='zh' ? '圣诞老人的拉普兰' : "Santa's Lapland";
  const [name,region] = (place?.label || '').split(',').map(value=>value.trim());
  if(language!=='zh') return name;
  const key=place?.id;
  const shard=Number.isSafeInteger(key) ? cityShards.get(key % 128) : null;
  return qualifiedNames.get(key)
    || (name==='Suzhou' && region==='Jiangsu' ? '苏州' : '')
    || (name==='Suzhou' && region==='Anhui' ? '宿州' : '')
    || places.get(name) || shard?.[key] || name;
}

async function loadCityLabel(place) {
  if (!Number.isSafeInteger(place?.id) || cityDisplay(place,'zh') !== cityDisplay(place,'en')) return;
  const key=place.id % 128;
  if (!cityShards.has(key)) {
    cityShards.set(key,fetch(new URL('./city-labels/'+key.toString(16).padStart(2,'0')+'.json',import.meta.url))
      .then(response=>response.ok?response.json():null)
      .catch(()=>null));
  }
  const values=await cityShards.get(key);
  if(values) cityShards.set(key,values);
  else cityShards.delete(key);
}

export function bindCityText(node, render, locations) {
  function update() {
    node.textContent=render(lang());
    if(lang()==='zh') Promise.all(locations.map(loadCityLabel)).then(()=>{
      if(node.isConnected && labels.get(node)===update) node.textContent=render(lang());
    });
  }
  labels.set(node,update);
  update();
}

const aliases = new Map([...places].map(([en, zh])=>[zh,en]));
export const cityQuery = value => aliases.get(value.trim()) || value;
const place = value => value.split(', ').map(s=>places.get(s) || s).join(' · ');
export function t(value, language=lang()) {
  if(language!=='zh' || typeof value!=='string')return value;
  if(words.has(value))return words.get(value);
  if(value.startsWith('For '))return '给 '+value.slice(4);
  if(value.startsWith('Christmas for '))return '给 '+value.slice(14)+' 的圣诞礼物';
  if(value.startsWith('Unwrap your gift, '))return value.slice(18)+'，拆开礼物';
  if(value.startsWith('Over '))return '飞越'+place(value.slice(5));
  if(value.startsWith('Departing from '))return '从'+place(value.slice(15))+'出发';
  if(value.startsWith('A Christmas delivery from '))return '来自'+place(value.slice(26))+'的圣诞礼物';
  if(value.includes(' → '))return value.split(' → ').map(place).join(' → ');
  if(value.endsWith(' apart'))return '相隔 '+t(value.slice(0,-6),language);
  if(value.startsWith('Santa flew '))return '圣诞老人飞了 '+t(value.slice(11),language);
  if(value.endsWith(' traveled'))return '已飞行 '+t(value.slice(0,-9),language);
  if(/^(≈ )?[\d,. ]+ (km|mi)$/.test(value))return value.replace(/km$/,'公里').replace(/mi$/,'英里');
  return place(value);
}

// Bind only template copy. User-entered values are never walked or replaced.
const labels = new Map();
let screen = [];
export function bindText(node, value) {
  labels.set(node,value);
  node.textContent=t(value);
}
export function bindScreen(root) {
  labels.clear();
  screen=[];
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node=walker.currentNode, raw=node.data, key=raw.trim();
    if(key) screen.push(()=>{node.data=raw.replace(key,()=>t(key))});
  }
  for(const attr of ['aria-label','placeholder']){
    for(const node of root.querySelectorAll('['+attr+']')){
      const key=node.getAttribute(attr);
      screen.push(()=>node.setAttribute(attr,t(key)));
    }
  }
  const dialog=root.querySelector('dialog form');
  if(dialog)dialog.prepend(document.querySelector('#language').cloneNode(false));
  if(dialog)dialog.firstChild.id='dialog-language';
  refresh();
}
function refresh(){
  const chinese=lang()==='zh';
  document.documentElement.lang=chinese?'zh-Hans':'en';
  document.title=t('Christmas, Delivered');
  document.querySelector('#app').setAttribute('aria-label',document.title);
  for(const button of document.querySelectorAll('#language,#dialog-language')){
    button.textContent=chinese?'EN':'中文';
    button.lang=chinese?'en':'zh-Hans';
    button.setAttribute('aria-label',chinese?'Switch to English':'切换到中文');
    button.onclick=()=>setLanguage(chinese?'en':'zh');
  }
  for(const update of screen)update();
  for(const [node,value] of labels) {
    if(typeof value==='function') value();
    else node.textContent=t(value);
  }
}
export function setLanguage(language) {
  history.replaceState(history.state,'',localizedURL(location.href,language));
  refresh();
  window.dispatchEvent(new Event('greeting-language'));
}
