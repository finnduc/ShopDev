const { model , Schema , Types } = require('mongoose');
const slugify = require('slugify');
const DOCUMENT_NAME = 'Product';
const COLLECTION_NAME = 'Products';

const productSchema = new Schema({
    product_name : { type: String, required: true },
    product_thumb: { type: String, required: true },
    product_description: String,
    product_slug: String,
    product_price: { type: Number, required: true },
    product_quantity: { type: Number, required: true },
    product_type: { type: String, required: true, enum: ['Keyboard', 'Mouse', 'Headphone', 'ComputerMonitor','Loudspeaker'] },
    product_shop: { type: String },
    product_attributes: { type: Schema.Types.Mixed, required: true },
    product_ratingsAverage: {
        type: Number,
        default: 4.5,
        min: [1, 'Rating must be above 1.0'],
        max: [5, 'Rating must be below 5.0'],
        set: (val) => Math.round(val * 10) / 10
    },
    product_variations: { type : Array , default: []},
    isDraft: { type: Boolean, default: true , index: true , select: false },
    isPublished: { type: Boolean, default: false , index: true, select: false },
} , {
    timestamps: true,
    collection: COLLECTION_NAME
});

// document middleware: run before .save() and .create()

productSchema.index({ product_name: 'text', product_description: 'text' });

productSchema.pre('save' , function ( next ) {
    this.product_slug = slugify(this.product_name, { lower: true });
    next();
});

// define schema clothing

const keyboardSchema = new Schema({
    product_shop: String,
    brand: {type : String , require : true },
    size: String,
    descriptionType: String
} , {
    timeseries: true,
    collection: 'Keyboard',
});

const mouseSchema = new Schema({
    product_shop: String,
    brand: {type : String , require : true },
    descriptionType: String
} , {
    timeseries: true,
    collection: 'Mouse',
});

const headphoneSchema = new Schema({
    product_shop: String,
    brand: {type : String , require : true },
    descriptionType: String
} , {
    timeseries: true,
    collection: 'Headphone',
});

const computerMonitorSchema = new Schema({
    product_shop: String,
    brand: {type : String , require : true },
    descriptionType: String
} , {
    timeseries: true,
    collection: 'ComputerMonitor',
});

const loudspeakerSchema = new Schema({
    product_shop: String,
    brand: {type : String , require : true },
    descriptionType: String
} , {
    timeseries: true,
    collection: 'Loudspeaker',
});

module.exports = {
    product: model(DOCUMENT_NAME, productSchema),
    keyboard: model('Keyboard' , keyboardSchema),
    mouse: model('Mouse' , mouseSchema),
    headphone: model('Headphone' , headphoneSchema),
    computermonitor: model('ComputerMonitor' , computerMonitorSchema),
    loudspeaker: model('Loudspeaker' , loudspeakerSchema)
}