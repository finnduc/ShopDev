

const getSelectData = (select = []) => {
    return Object.fromEntries(select.map(el => [el, 1]));
};
// Hàm này có thể hữu ích khi bạn cần đánh dấu những trường đã được "chọn" (selected) bằng giá trị 1.

const getUnSelectData = (select = []) => {
    return Object.fromEntries(select.map(el => [el, 0]));
};
//Hàm này có thể dùng để đánh dấu các trường không được "chọn" bằng giá trị 0.

module.exports = {
    getSelectData,
    getUnSelectData
} ;