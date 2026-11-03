var BASE_DEVICE_WIDTH = 750;
var isIOS=navigator.userAgent.match("iPhone");
var deviceWidth = window.screen.width || 375;
var deviceDPR = window.devicePixelRatio || 2;
var checkDeviceWidth = window.__checkDeviceWidth__ || function() {
var newDeviceWidth = window.screen.width || 375
var newDeviceDPR = window.devicePixelRatio || 2
var newDeviceHeight = window.screen.height || 375
if (window.screen.orientation && /^landscape/.test(window.screen.orientation.type || '')) newDeviceWidth = newDeviceHeight
if (newDeviceWidth !== deviceWidth || newDeviceDPR !== deviceDPR) {
deviceWidth = newDeviceWidth
deviceDPR = newDeviceDPR
}
}
checkDeviceWidth()
var eps = 1e-4;
var transformRPX = window.__transformRpx__ || function(number, newDeviceWidth) {
if ( number === 0 ) return 0;
number = number / BASE_DEVICE_WIDTH * ( newDeviceWidth || deviceWidth );
number = Math.floor(number + eps);
if (number === 0) {
if (deviceDPR === 1 || !isIOS) {
return 1;
} else {
return 0.5;
}
}
return number;
}
window.__rpxRecalculatingFuncs__ = window.__rpxRecalculatingFuncs__ || [];
var __COMMON_STYLESHEETS__ = __COMMON_STYLESHEETS__||{}
%s
var setCssToHead = function(file, _xcInvalid, info) {
var Ca = {};
var css_id;
var info = info || {};
var _C = __COMMON_STYLESHEETS__
function makeup(file, opt) {
var _n = typeof(file) === "string";
if ( _n && Ca.hasOwnProperty(file)) return "";
if ( _n ) Ca[file] = 1;
var ex = _n ? _C[file] : file;
var res="";
for (var i = ex.length - 1; i >= 0; i--) {
var content = ex[i];
if (typeof(content) === "object")
{
var op = content[0];
if ( op == 0 )
res = transformRPX(content[1], opt.deviceWidth) + (window.__convertRpxToVw__ ? "vw" : "px") + res;
else if ( op == 1)
res = opt.suffix + res;
else if ( op == 2 )
res = makeup(content[1], opt) + res;
}
else
res = content + res
}
return res;
}
var styleSheetManager = window.__styleSheetManager2__
var rewritor = function(suffix, opt, style){
opt = opt || {};
suffix = suffix || "";
opt.suffix = suffix;
if ( opt.allowIllegalSelector != undefined && _xcInvalid != undefined )
{
if ( opt.allowIllegalSelector )
console.warn( "For developer:" + _xcInvalid );
else
{
console.error( _xcInvalid );
}
}
Ca={};
css = makeup(file, opt);
if (styleSheetManager) {
var key = (info.path || Math.random()) + ':' + suffix
if (!style) {
styleSheetManager.addItem(key, info.path);
window.__rpxRecalculatingFuncs__.push(function(size){
opt.deviceWidth = size.width;
rewritor(suffix, opt, true);
});
}
styleSheetManager.setCss(key, css);
return;
}
if ( !style )
{
var head = document.head || document.getElementsByTagName('head')[0];
style = document.createElement('style');
style.type = 'text/css';
style.setAttribute( "wxss:path", info.path );
head.appendChild(style);
window.__rpxRecalculatingFuncs__.push(function(size){
opt.deviceWidth = size.width;
rewritor(suffix, opt, style);
});
}
if (style.styleSheet) {
style.styleSheet.cssText = css;
} else {
if ( style.childNodes.length == 0 )
style.appendChild(document.createTextNode(css));
else
style.childNodes[0].nodeValue = css;
}
}
return rewritor;
}
setCssToHead(["body { min-height: 100%; color: #583015; font-family: \x22PingFang SC\x22, \x22Microsoft YaHei\x22, sans-serif; background-color: #f3d699; background-image: url(\x22data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22180%22%20height%3D%22180%22%20viewBox%3D%220%200%20180%20180%22%3E%3Cpath%20d%3D%22M13%2029l1%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M84%2076l2%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M155%20123l3%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M46%20170l4%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M117%2037l1%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M8%2084l2%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M79%20131l3%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M150%20178l4%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M41%2045l1%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M112%2092l2%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M3%20139l3%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M74%206l4%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M145%2053l1%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M36%20100l2%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M107%20147l3%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M178%2014l4%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M69%2061l1%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M140%20108l2%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M31%20155l3%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M102%2022l4%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M173%2069l1%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M64%20116l2%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M135%20163l3%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M26%2030l4%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M97%2077l1%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M168%20124l2%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M59%20171l3%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M130%2038l4%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M21%2085l1%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M92%20132l2%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M163%20179l3%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M54%2046l4%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M125%2093l1%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M16%20140l2%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M87%207l3%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M158%2054l4%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M49%20101l1%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M120%20148l2%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M11%2015l3%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M82%2062l4%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M153%20109l1%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M44%20156l2%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M115%2023l3%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M6%2070l4%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M77%20117l1%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M148%20164l2%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M39%2031l3%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M110%2078l4%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M1%20125l1%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M72%20172l2%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M143%2039l3%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M34%2086l4%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M105%20133l1%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M176%200l2%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M67%2047l3%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M138%2094l4%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M29%20141l1%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M100%208l2%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M171%2055l3%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M62%20102l4%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M133%20149l1%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M24%2016l2%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M95%2063l3%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M166%20110l4%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M57%20157l1%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M128%2024l2%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M19%2071l3%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M90%20118l4%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M161%20165l1%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M52%2032l2%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M123%2079l3%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M14%20126l4%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M85%20173l1%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M156%2040l2%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M47%2087l3%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M118%20134l4%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M9%201l1%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M80%2048l2%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M151%2095l3%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M42%20142l4%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M113%209l1%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M4%2056l2%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M75%20103l3%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M146%20150l4%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M37%2017l1%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M108%2064l2%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M179%20111l3%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M70%20158l4%20-1%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.12%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M141%2025l1%200%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3Cpath%20d%3D%22M32%2072l2%201%22%20stroke%3D%22%23985f25%22%20stroke-opacity%3D%22.055%22%20stroke-width%3D%22.7%22%2F%3E%3C%2Fsvg%3E\x22), radial-gradient(ellipse at 50% 32%, #fff5c9 0%, #f7dfaa 66%, #ddb273 100%); }\nwx-button { font: inherit; line-height: 1.4; }\nwx-button::after { border: 0; }\n.",[1],"page { min-height: 100vh; box-sizing: border-box; padding: ",[0,32],"; }\n.",[1],"muted { color: #96754e; }\n.",[1],"count-row { display: flex; gap: ",[0,18],"; }\n.",[1],"count-button { flex: 1; margin: 0; padding: ",[0,20]," 0; border: ",[0,2]," solid #c6a36b; border-radius: ",[0,22],"; background: linear-gradient(145deg, #ffffef, #f5e7bc); color: #77502b; box-shadow: inset 0 ",[0,2]," 0 #fffef4, 0 ",[0,4]," 0 #98672b24; }\n.",[1],"count-button--active { border-color: #925224; background: linear-gradient(145deg, #bd7e35, #955322); color: #fff8da; box-shadow: inset 0 ",[0,2]," 0 #dca95f, 0 ",[0,4]," 0 #74401d; }\n.",[1],"count-button--pressed { opacity: .8; }\n.",[1],"primary-button, .",[1],"secondary-button { width: 100%; margin: 0; padding: ",[0,27]," ",[0,20],"; border: ",[0,2]," solid #9f713e; border-radius: ",[0,26],"; font-size: ",[0,30],"; font-weight: 600; }\n.",[1],"primary-button { color: #fff7d3; background: linear-gradient(135deg, #ba7933, #925020); box-shadow: inset 0 ",[0,2]," 0 #dfb873, 0 ",[0,6]," 0 #774019, 0 ",[0,12]," ",[0,22]," #98672b25; }\n.",[1],"secondary-button { color: #70451f; background: linear-gradient(145deg, #ffffef, #faefc9); box-shadow: inset 0 0 0 ",[0,4]," #fffdf1, 0 ",[0,5]," ",[0,10]," #98672b18; }\n.",[1],"result-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: ",[0,20],"; margin-bottom: ",[0,20],"; }\n.",[1],"result-item { padding: ",[0,32]," ",[0,16],"; border: ",[0,2]," solid #ba9a63; border-radius: ",[0,26],"; text-align: center; background: linear-gradient(145deg, #ffffef, #faf0c9); box-shadow: inset 0 0 0 ",[0,5]," #fffef1, 0 ",[0,6]," ",[0,14]," #98672b20; }\n.",[1],"result-label { font-size: ",[0,26],"; color: #8c6941; }\n.",[1],"result-value { margin-top: ",[0,14],"; font-size: ",[0,46],"; font-weight: 700; }\n.",[1],"result-unit { margin-left: ",[0,6],"; font-size: ",[0,24],"; font-weight: 400; }\n.",[1],"result-heading { margin: ",[0,40]," 0 ",[0,24],"; text-align: center; font-size: ",[0,42],"; font-weight: 700; }\n.",[1],"result-decoration { color: #b57b2e; text-align: center; letter-spacing: ",[0,16],"; font-size: ",[0,30],"; }\n",])( typeof __wxAppSuffixCode__ == "undefined"? undefined : __wxAppSuffixCode__ );